import { z } from "zod";

/**
 * Zod schemas — the single validation layer for API + MCP tool inputs
 * (PRD §17.4: "Zod for all input validation; no any").
 */

// ── Three-layer brain (PRD §11) ──────────────────────────────────────────────
export const LayerTypeSchema = z.enum(["IDENTITY", "OPERATIONS", "VOICE"]);
export type LayerType = z.infer<typeof LayerTypeSchema>;

export const EntityTypeSchema = z.enum([
  "PERSON",
  "COMPANY",
  "CLIENT",
  "PROJECT",
  "PRODUCT",
  "PROCESS",
  "POLICY",
  "PRICING_RULE",
  "OTHER",
]);
export type EntityType = z.infer<typeof EntityTypeSchema>;

export const SourceTypeSchema = z.enum([
  "GMAIL",
  "GDRIVE",
  "SLACK",
  "NOTION",
  "UPLOAD",
]);
export type SourceType = z.infer<typeof SourceTypeSchema>;

// ── Citations (PRD §5 "grounded or silent", §10 M5) ──────────────────────────
export const CitationSchema = z.object({
  chunkId: z.string(),
  documentId: z.string(),
  uri: z.string().nullable().optional(),
});
export type Citation = z.infer<typeof CitationSchema>;

// ── Retrieval (PRD §13) ──────────────────────────────────────────────────────
export const SearchPassageSchema = z.object({
  chunkId: z.string(),
  documentId: z.string(),
  text: z.string(),
  score: z.number(),
  uri: z.string().nullable().optional(),
});
export type SearchPassage = z.infer<typeof SearchPassageSchema>;

// ── MCP tool inputs (PRD §8.1) ───────────────────────────────────────────────
// Designed as tool calls only (the Claude API MCP connector supports tool calls
// only — §8). Every tool validates its input through these schemas.

export const SearchBrainInput = z.object({
  query: z.string().min(1),
  top_k: z.number().int().min(1).max(50).optional().default(8),
  layer: LayerTypeSchema.optional(),
});
export type SearchBrainInput = z.infer<typeof SearchBrainInput>;

export const GetEntityInput = z
  .object({
    entity_id: z.string().optional(),
    name: z.string().optional(),
  })
  .refine((v) => Boolean(v.entity_id || v.name), {
    message: "Provide either entity_id or name",
  });
export type GetEntityInput = z.infer<typeof GetEntityInput>;

export const ListEntitiesInput = z.object({
  type: EntityTypeSchema,
  filter: z.string().optional(),
});
export type ListEntitiesInput = z.infer<typeof ListEntitiesInput>;

export const GetBrainSummaryInput = z.object({
  layer: LayerTypeSchema.optional(),
});
export type GetBrainSummaryInput = z.infer<typeof GetBrainSummaryInput>;

export const GetRecentChangesInput = z.object({
  since: z.string().datetime().optional(),
});
export type GetRecentChangesInput = z.infer<typeof GetRecentChangesInput>;

// ── Web API request bodies (PRD §10 M2/M5) ───────────────────────────────────
export const IngestRequest = z.object({
  title: z.string().optional(),
  uri: z.string().optional(),
  mimeType: z.string().optional(),
  text: z.string().min(1),
});
export type IngestRequest = z.infer<typeof IngestRequest>;

export const ChatRequest = z.object({
  message: z.string().min(1),
  conversationId: z.string().optional(),
});
export type ChatRequest = z.infer<typeof ChatRequest>;

/** The MCP tool names a tenant token's scopes can allowlist (PRD §8.1). */
export const McpToolName = z.enum([
  "search_brain",
  "get_entity",
  "list_entities",
  "get_brain_summary",
  "get_voice_guide",
  "get_recent_changes",
]);
export type McpToolName = z.infer<typeof McpToolName>;
