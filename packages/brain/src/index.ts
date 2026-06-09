/**
 * @adaapt/brain — Layer 2 world-model assembly + the retrieval service
 * (PRD §11, §13). Built in Phase 1/2:
 *   - entity extraction + resolution into typed Entity/Relationship rows
 *   - three-layer (Identity/Operations/Voice) assembly, edit/versioning, gaps report
 *   - hybrid retrieval (pgvector cosine + tsvector FTS, RRF) + Voyage rerank
 *
 * The retrieval service is the single chokepoint the web chat, MCP server, and
 * agents all call. It MUST filter by tenantId in SQL *and* run under RLS
 * (withTenant), and honor source/entity restriction flags + MCP token scopes
 * (PRD §13 guardrails, §14.2). Phase 0 establishes the seam.
 */
export const RETRIEVAL_SERVICE = "brain.retrieval";
