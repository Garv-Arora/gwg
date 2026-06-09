/**
 * Embedding abstraction (PRD §7, §13). Production uses Voyage `voyage-3-large`
 * at 1024 dims; tests/local use a deterministic feature-hashing embedder so the
 * pipeline + retrieval are runnable in CI with no API keys or network.
 *
 * `inputType` distinguishes corpus documents from search queries (Voyage).
 */
import { embed as voyageEmbed, EMBEDDING_DIMENSION } from "@adaapt/llm";

export type EmbedInputType = "document" | "query";

export interface Embedder {
  readonly dimension: number;
  embed(texts: string[], inputType: EmbedInputType): Promise<number[][]>;
}

/** Voyage-backed embedder (production). */
export class VoyageEmbedder implements Embedder {
  readonly dimension = EMBEDDING_DIMENSION;
  async embed(texts: string[], inputType: EmbedInputType): Promise<number[][]> {
    return voyageEmbed(texts, inputType);
  }
}

/**
 * Deterministic feature-hashing embedder. Tokens are hashed into buckets and
 * the vector is L2-normalized, so texts that share words land close in cosine
 * space — enough for the vector half of hybrid retrieval to behave sensibly in
 * tests without a model. NOT for production (no semantic generalization).
 */
export class HashingEmbedder implements Embedder {
  constructor(readonly dimension: number = EMBEDDING_DIMENSION) {}

  async embed(
    texts: string[],
    _inputType: EmbedInputType = "document",
  ): Promise<number[][]> {
    return texts.map((t) => this.embedOne(t));
  }

  private embedOne(text: string): number[] {
    const v = new Array<number>(this.dimension).fill(0);
    for (const token of text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean)) {
      const h = fnv1a(token);
      const bucket = h % this.dimension;
      const sign = (h & 1) === 0 ? 1 : -1;
      v[bucket] = (v[bucket] ?? 0) + sign;
    }
    const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
    return v.map((x) => x / norm);
  }
}

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Select the embedder from env (EMBEDDINGS_BACKEND=voyage|hashing). */
export function embedderFromEnv(): Embedder {
  return process.env.EMBEDDINGS_BACKEND === "hashing"
    ? new HashingEmbedder()
    : new VoyageEmbedder();
}
