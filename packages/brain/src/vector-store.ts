/**
 * Vector store abstraction (PRD §6.3 ADR; vector backend = Turbopuffer per the
 * MVP decision). Two implementations behind one interface:
 *
 *  - TurbopufferStore (production): one **namespace per tenant** (`t_{tenantId}`),
 *    so tenant vectors are physically partitioned. Authoritative content + access
 *    control still live in the RLS-isolated Postgres — the isolation moat (§14)
 *    is preserved even though embeddings live outside the DB.
 *  - PgVectorStore (local/CI): embeddings in the Postgres `Chunk.embedding`
 *    column, queried via pgvector `<=>` cosine under withTenant() so RLS scopes
 *    the search. Lets the whole pipeline run in tests without external services.
 *
 * Both are id+vector stores; passages are always hydrated from Postgres by id,
 * so the store never holds the source text.
 */
import type { PrismaClient } from "@adaapt/db";
import { withTenant } from "@adaapt/db";

export interface VectorItem {
  id: string; // Chunk id
  vector: number[];
  documentId?: string;
}

export interface VectorHit {
  id: string;
  score: number; // cosine similarity in [−1, 1]; higher is better
}

export interface VectorStore {
  upsert(tenantId: string, items: VectorItem[]): Promise<void>;
  query(tenantId: string, vector: number[], topK: number): Promise<VectorHit[]>;
  delete(tenantId: string, ids: string[]): Promise<void>;
}

const toVectorLiteral = (v: number[]) => `[${v.join(",")}]`;

/** pgvector-backed store (local/CI). RLS-scoped via withTenant(). */
export class PgVectorStore implements VectorStore {
  constructor(private readonly prisma: PrismaClient) {}

  async upsert(tenantId: string, items: VectorItem[]): Promise<void> {
    if (items.length === 0) return;
    await withTenant(
      tenantId,
      async (tx) => {
        for (const item of items) {
          // Chunk row is created by the pipeline first; we set its embedding.
          await tx.$executeRawUnsafe(
            `UPDATE "Chunk" SET embedding = $1::vector WHERE id = $2`,
            toVectorLiteral(item.vector),
            item.id,
          );
        }
      },
      this.prisma,
    );
  }

  async query(
    tenantId: string,
    vector: number[],
    topK: number,
  ): Promise<VectorHit[]> {
    return withTenant(
      tenantId,
      async (tx) => {
        const rows = await tx.$queryRawUnsafe<{ id: string; score: number }[]>(
          `SELECT id, 1 - (embedding <=> $1::vector) AS score
             FROM "Chunk"
            WHERE embedding IS NOT NULL
            ORDER BY embedding <=> $1::vector
            LIMIT $2`,
          toVectorLiteral(vector),
          topK,
        );
        return rows.map((r) => ({ id: r.id, score: Number(r.score) }));
      },
      this.prisma,
    );
  }

  async delete(tenantId: string, ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await withTenant(
      tenantId,
      async (tx) => {
        await tx.$executeRawUnsafe(
          `UPDATE "Chunk" SET embedding = NULL WHERE id = ANY($1::text[])`,
          ids,
        );
      },
      this.prisma,
    );
  }
}

/**
 * Turbopuffer-backed store (production). Uses the REST API directly (no SDK
 * dependency). Each tenant gets its own namespace, so a query can only ever
 * touch one tenant's vectors.
 */
export class TurbopufferStore implements VectorStore {
  private readonly base: string;
  constructor(
    private readonly apiKey = process.env.TURBOPUFFER_API_KEY ?? "",
    region = process.env.TURBOPUFFER_REGION ?? "gcp-us-central1",
  ) {
    this.base = `https://${region}.turbopuffer.com/v2`;
  }

  private ns(tenantId: string): string {
    return `t_${tenantId}`;
  }

  private async call<T>(path: string, body: unknown): Promise<T> {
    if (!this.apiKey) throw new Error("TURBOPUFFER_API_KEY is not set");
    const res = await fetch(`${this.base}${path}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(
        `Turbopuffer ${path} failed: ${res.status} ${await res.text()}`,
      );
    }
    return (await res.json()) as T;
  }

  async upsert(tenantId: string, items: VectorItem[]): Promise<void> {
    if (items.length === 0) return;
    await this.call(`/namespaces/${this.ns(tenantId)}`, {
      upsert_rows: items.map((i) => ({
        id: i.id,
        vector: i.vector,
        documentId: i.documentId ?? null,
      })),
      distance_metric: "cosine_distance",
    });
  }

  async query(
    tenantId: string,
    vector: number[],
    topK: number,
  ): Promise<VectorHit[]> {
    const res = await this.call<{ rows: { id: string; $dist: number }[] }>(
      `/namespaces/${this.ns(tenantId)}/query`,
      {
        rank_by: ["vector", "ANN", vector],
        top_k: topK,
        include_attributes: false,
      },
    );
    // Turbopuffer returns cosine distance; convert to similarity.
    return (res.rows ?? []).map((r) => ({ id: r.id, score: 1 - r.$dist }));
  }

  async delete(tenantId: string, ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await this.call(`/namespaces/${this.ns(tenantId)}`, { deletes: ids });
  }
}

/** Select the vector store from env (VECTOR_BACKEND=turbopuffer|pgvector). */
export function vectorStoreFromEnv(prisma: PrismaClient): VectorStore {
  return process.env.VECTOR_BACKEND === "pgvector"
    ? new PgVectorStore(prisma)
    : new TurbopufferStore();
}
