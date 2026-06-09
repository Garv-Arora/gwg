/**
 * Voyage AI client (PRD §7): `voyage-3-large` embeddings at output_dimension
 * 1024 (matching the pgvector vector(1024) column), and `rerank-2` for top-k
 * precision before generation (§13). Voyage has no official TS SDK, so we call
 * the REST API directly.
 */

const VOYAGE_BASE = "https://api.voyageai.com/v1";
export const EMBEDDING_MODEL = "voyage-3-large";
export const EMBEDDING_DIMENSION = 1024;
export const RERANK_MODEL = "rerank-2";

function apiKey(): string {
  const key = process.env.VOYAGE_API_KEY;
  if (!key) throw new Error("VOYAGE_API_KEY is not set");
  return key;
}

async function voyageFetch<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${VOYAGE_BASE}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey()}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Voyage ${path} failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as T;
}

/** `input_type` distinguishes corpus documents from search queries (Voyage). */
export type EmbedInputType = "document" | "query";

interface EmbeddingResponse {
  data: { embedding: number[]; index: number }[];
}

/** Embed one or more texts → 1024-dim vectors, ordered to match `texts`. */
export async function embed(
  texts: string[],
  inputType: EmbedInputType = "document",
): Promise<number[][]> {
  if (texts.length === 0) return [];
  const json = await voyageFetch<EmbeddingResponse>("/embeddings", {
    model: EMBEDDING_MODEL,
    input: texts,
    input_type: inputType,
    output_dimension: EMBEDDING_DIMENSION,
  });
  return json.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}

interface RerankResponse {
  data: { index: number; relevance_score: number }[];
}

export interface RerankResult {
  index: number;
  score: number;
}

/** Rerank `documents` against `query`; returns indices + scores, best first. */
export async function rerank(
  query: string,
  documents: string[],
  topK?: number,
): Promise<RerankResult[]> {
  if (documents.length === 0) return [];
  const json = await voyageFetch<RerankResponse>("/rerank", {
    model: RERANK_MODEL,
    query,
    documents,
    top_k: topK,
  });
  return json.data
    .map((d) => ({ index: d.index, score: d.relevance_score }))
    .sort((a, b) => b.score - a.score);
}
