import { rerank } from "@adaapt/llm";
import type { Reranker } from "./retrieval.js";

/** Voyage `rerank-2` reranker (production; PRD §13). */
export class VoyageReranker implements Reranker {
  async rerank(query: string, docs: string[], topK?: number) {
    return rerank(query, docs, topK);
  }
}
