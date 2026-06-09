/**
 * Hybrid, entity-aware retrieval service (PRD §13) — the single chokepoint the
 * web chat, the MCP server, and agents all call.
 *
 *   vector (Turbopuffer/pgvector) + keyword (Postgres tsvector) → RRF fuse
 *   → hydrate from RLS Postgres → optional rerank → attach entity graph
 *
 * Guardrails: every Postgres read runs under withTenant() so RLS scopes it
 * (§13, §14); restricted sources/entities are excluded for MCP actors unless
 * their token scopes allow it.
 */
import type { PrismaClient } from "@adaapt/db";
import { withTenant } from "@adaapt/db";
import type {
  Citation,
  SearchPassage,
  TenantContext,
  LayerType,
} from "@adaapt/shared";
import type { Embedder } from "./embeddings.js";
import type { VectorStore } from "./vector-store.js";
import { reciprocalRankFusion } from "./rrf.js";

export interface Reranker {
  rerank(
    query: string,
    docs: string[],
    topK?: number,
  ): Promise<{ index: number; score: number }[]>;
}

export interface RetrievalDeps {
  prisma: PrismaClient;
  embedder: Embedder;
  vectorStore: VectorStore;
  reranker?: Reranker;
}

export interface EntityHit {
  id: string;
  type: string;
  name: string;
  attributes: unknown;
  relationships: { predicate: string; otherName: string; otherId: string }[];
}

export interface RetrievalResult {
  passages: SearchPassage[];
  entities: EntityHit[];
}

export interface RetrieveInput {
  query: string;
  topK?: number;
  layer?: LayerType;
}

const POOL_MULTIPLIER = 4;

export async function retrieve(
  deps: RetrievalDeps,
  ctx: TenantContext,
  input: RetrieveInput,
): Promise<RetrievalResult> {
  const topK = input.topK ?? 8;
  const pool = topK * POOL_MULTIPLIER;
  const isMcp = ctx.scopes !== null; // MCP actor — enforce source/entity restrictions

  // 1. Vector + keyword candidate lists (both tenant-scoped).
  const [qvec] = await deps.embedder.embed([input.query], "query");
  const vectorHits = await deps.vectorStore.query(ctx.tenantId, qvec!, pool);

  const keywordIds = await withTenant(
    ctx.tenantId,
    async (tx) => {
      const rows = await tx.$queryRawUnsafe<{ id: string }[]>(
        `SELECT id FROM "Chunk"
          WHERE "textSearch" @@ websearch_to_tsquery('english', $1)
          ORDER BY ts_rank("textSearch", websearch_to_tsquery('english', $1)) DESC
          LIMIT $2`,
        input.query,
        pool,
      );
      return rows.map((r) => r.id);
    },
    deps.prisma,
  );

  // 2. Fuse.
  const fused = reciprocalRankFusion([
    vectorHits.map((h) => h.id),
    keywordIds,
  ]).slice(0, pool);
  const order = new Map(fused.map((f, i) => [f.id, i]));

  // 3. Hydrate passages from RLS Postgres, honoring restrictions.
  let passages = await withTenant(
    ctx.tenantId,
    async (tx) => {
      const chunks = await tx.chunk.findMany({
        where: { id: { in: fused.map((f) => f.id) } },
        select: {
          id: true,
          text: true,
          documentId: true,
          document: {
            select: { uri: true, source: { select: { restricted: true } } },
          },
        },
      });
      return chunks
        .filter((c) => !(isMcp && c.document.source.restricted))
        .map<SearchPassage>((c) => ({
          chunkId: c.id,
          documentId: c.documentId,
          text: c.text,
          uri: c.document.uri,
          score: 1 - (order.get(c.id) ?? fused.length) / fused.length,
        }))
        .sort((a, b) => order.get(a.chunkId)! - order.get(b.chunkId)!);
    },
    deps.prisma,
  );

  // 4. Optional rerank for top-k precision.
  if (deps.reranker && passages.length > 1) {
    const ranked = await deps.reranker.rerank(
      input.query,
      passages.map((p) => p.text),
      topK,
    );
    passages = ranked.map((r) => ({ ...passages[r.index]!, score: r.score }));
  }
  passages = passages.slice(0, topK);

  // 5. Entity-aware augmentation: entities named in the query + their 1-hop graph.
  const entities = await entityGraphFor(deps, ctx, input.query, isMcp);

  return { passages, entities };
}

async function entityGraphFor(
  deps: RetrievalDeps,
  ctx: TenantContext,
  query: string,
  isMcp: boolean,
): Promise<EntityHit[]> {
  const q = query.toLowerCase();
  return withTenant(
    ctx.tenantId,
    async (tx) => {
      const candidates = await tx.entity.findMany({
        where: isMcp ? { restricted: false } : {},
        take: 500,
        select: {
          id: true,
          type: true,
          name: true,
          attributes: true,
          fromRels: {
            select: {
              predicate: true,
              toEntity: { select: { id: true, name: true } },
            },
          },
          toRels: {
            select: {
              predicate: true,
              fromEntity: { select: { id: true, name: true } },
            },
          },
        },
      });
      return candidates
        .filter((e) => e.name.length > 2 && q.includes(e.name.toLowerCase()))
        .slice(0, 5)
        .map<EntityHit>((e) => ({
          id: e.id,
          type: e.type,
          name: e.name,
          attributes: e.attributes,
          relationships: [
            ...e.fromRels.map((r) => ({
              predicate: r.predicate,
              otherName: r.toEntity.name,
              otherId: r.toEntity.id,
            })),
            ...e.toRels.map((r) => ({
              predicate: r.predicate,
              otherName: r.fromEntity.name,
              otherId: r.fromEntity.id,
            })),
          ],
        }));
    },
    deps.prisma,
  );
}

/** Map passages to citation records (PRD §10 M5). */
export function toCitations(passages: SearchPassage[]): Citation[] {
  return passages.map((p) => ({
    chunkId: p.chunkId,
    documentId: p.documentId,
    uri: p.uri ?? null,
  }));
}
