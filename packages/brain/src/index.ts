/**
 * @adaapt/brain — Layer 2 world-model assembly + the retrieval service
 * (PRD §11, §13). The retrieval service is the single chokepoint the web chat,
 * the MCP server, and agents all call; it is tenant-scoped via withTenant() so
 * RLS enforces isolation on every read.
 */
export const RETRIEVAL_SERVICE = "brain.retrieval";

export * from "./embeddings.js";
export * from "./vector-store.js";
export * from "./rrf.js";
export * from "./entities.js";
export * from "./retrieval.js";
export * from "./reranker.js";
export * from "./chat.js";
export * from "./deps.js";
