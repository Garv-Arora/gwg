/**
 * Document ingestion pipeline (PRD §12). Idempotent per (sourceId, externalId):
 *   extract → chunk → embed → store vectors → extract entities → resolve graph.
 *
 * DB writes run under withTenant() so RLS scopes them; embedding + vector upsert
 * happen between transactions (no nested transactions). Re-ingesting unchanged
 * content is a no-op (content-hash short-circuit); changed content replaces the
 * document's chunks. Human-edited entities are never clobbered (§10 M4).
 */
import { withTenant, type Prisma, type PrismaClient } from "@adaapt/db";
import { writeAudit, type TenantContext } from "@adaapt/shared";
import type { Embedder, VectorStore, EntityExtractor } from "@adaapt/brain";
import { extractText } from "./extract.js";
import { chunkText, estimateTokens } from "./chunk.js";

export interface IngestDeps {
  prisma: PrismaClient;
  embedder: Embedder;
  vectorStore: VectorStore;
  extractor: EntityExtractor;
}

export interface IngestInput {
  sourceId: string;
  externalId?: string;
  title?: string;
  uri?: string;
  mimeType?: string;
  content: string | Buffer;
}

export interface IngestResult {
  documentId: string;
  chunks: number;
  entities: number;
  relationships: number;
  skipped: boolean;
}

function mergeRefs(existing: Prisma.JsonValue | null, docId: string): string[] {
  const arr = Array.isArray(existing) ? (existing as string[]) : [];
  return arr.includes(docId) ? arr : [...arr, docId];
}

export async function ingestDocument(
  deps: IngestDeps,
  ctx: TenantContext,
  input: IngestInput,
): Promise<IngestResult> {
  const { tenantId } = ctx;
  const { text, contentHash } = extractText(input.content, input.mimeType);
  const externalId = input.externalId ?? contentHash;

  // ── Phase A: document + chunk rows (transactional) ──
  const prep = await withTenant(
    tenantId,
    async (tx) => {
      const existing = await tx.document.findUnique({
        where: {
          sourceId_externalId: { sourceId: input.sourceId, externalId },
        },
      });
      if (existing && existing.contentHash === contentHash) {
        return {
          documentId: existing.id,
          chunks: [] as { id: string; text: string }[],
          skipped: true,
        };
      }

      let documentId: string;
      if (existing) {
        await tx.chunk.deleteMany({ where: { documentId: existing.id } });
        const upd = await tx.document.update({
          where: { id: existing.id },
          data: {
            title: input.title,
            uri: input.uri,
            mimeType: input.mimeType,
            rawText: text,
            contentHash,
          },
        });
        documentId = upd.id;
      } else {
        const created = await tx.document.create({
          data: {
            tenantId,
            sourceId: input.sourceId,
            externalId,
            title: input.title,
            uri: input.uri,
            mimeType: input.mimeType,
            rawText: text,
            contentHash,
          },
        });
        documentId = created.id;
      }

      const pieces = chunkText(text);
      const chunks: { id: string; text: string }[] = [];
      for (let i = 0; i < pieces.length; i++) {
        const c = await tx.chunk.create({
          data: {
            tenantId,
            documentId,
            ordinal: i,
            text: pieces[i]!,
            tokenCount: estimateTokens(pieces[i]!),
          },
        });
        chunks.push({ id: c.id, text: pieces[i]! });
      }
      return { documentId, chunks, skipped: false };
    },
    deps.prisma,
  );

  if (prep.skipped) {
    return {
      documentId: prep.documentId,
      chunks: 0,
      entities: 0,
      relationships: 0,
      skipped: true,
    };
  }

  // ── Phase B: embed + store vectors (no transaction) ──
  if (prep.chunks.length > 0) {
    const vectors = await deps.embedder.embed(
      prep.chunks.map((c) => c.text),
      "document",
    );
    await deps.vectorStore.upsert(
      tenantId,
      prep.chunks.map((c, i) => ({
        id: c.id,
        vector: vectors[i]!,
        documentId: prep.documentId,
      })),
    );
  }

  // ── Phase C: entity graph (transactional) ──
  const extraction = await deps.extractor.extract(text);
  const counts = await withTenant(
    tenantId,
    async (tx) => {
      const deduped = new Map<string, (typeof extraction.entities)[number]>();
      for (const e of extraction.entities) {
        deduped.set(`${e.type}::${e.name.toLowerCase()}`, e);
      }

      const nameToId = new Map<string, string>();
      let entityCount = 0;
      for (const e of deduped.values()) {
        const found = await tx.entity.findUnique({
          where: {
            tenantId_type_name: { tenantId, type: e.type, name: e.name },
          },
        });
        if (found) {
          nameToId.set(e.name.toLowerCase(), found.id);
          if (!found.edited) {
            await tx.entity.update({
              where: { id: found.id },
              data: {
                sourceRefs: mergeRefs(found.sourceRefs, prep.documentId),
                attributes:
                  (e.attributes as Prisma.InputJsonValue) ?? undefined,
                confidence: e.confidence ?? found.confidence ?? undefined,
              },
            });
          }
        } else {
          const created = await tx.entity.create({
            data: {
              tenantId,
              type: e.type,
              name: e.name,
              attributes: (e.attributes as Prisma.InputJsonValue) ?? undefined,
              confidence: e.confidence ?? undefined,
              sourceRefs: [prep.documentId],
            },
          });
          nameToId.set(e.name.toLowerCase(), created.id);
          entityCount++;
        }
      }

      let relCount = 0;
      for (const r of extraction.relationships) {
        const fromId = nameToId.get(r.fromName.toLowerCase());
        const toId = nameToId.get(r.toName.toLowerCase());
        if (!fromId || !toId || fromId === toId) continue;
        const exists = await tx.relationship.findFirst({
          where: {
            tenantId,
            fromEntityId: fromId,
            toEntityId: toId,
            predicate: r.predicate,
          },
        });
        if (!exists) {
          await tx.relationship.create({
            data: {
              tenantId,
              fromEntityId: fromId,
              toEntityId: toId,
              predicate: r.predicate,
            },
          });
          relCount++;
        }
      }

      await writeAudit(tx, ctx, {
        action: "source.sync",
        target: prep.documentId,
        metadata: {
          chunks: prep.chunks.length,
          entities: entityCount,
          relationships: relCount,
        },
      });
      return { entityCount, relCount };
    },
    deps.prisma,
  );

  return {
    documentId: prep.documentId,
    chunks: prep.chunks.length,
    entities: counts.entityCount,
    relationships: counts.relCount,
    skipped: false,
  };
}
