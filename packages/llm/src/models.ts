/**
 * Claude model routing (PRD §7.1). Model strings are used exactly as specified
 * in the PRD (§17.5: "use model strings exactly as in §7.1").
 */
export const MODELS = {
  /** Heavy structuring: entity extraction, SOP synthesis, brain assembly. */
  STRUCTURING: "claude-opus-4-8",
  /** Grounded chat + retrieval synthesis (interactive). */
  CHAT: "claude-sonnet-4-6",
  /** Cheap classification, dedup, routing, freshness checks (high volume). */
  BACKGROUND: "claude-haiku-4-5-20251001",
} as const;

export type ModelTask = keyof typeof MODELS;

/** The three brain-structuring/serving tasks map to a model each. */
export function modelFor(task: ModelTask): string {
  return MODELS[task];
}

/**
 * MCP connector beta header for the Claude API `mcp_servers` parameter (PRD §8.2,
 * §20). Consumed when a backend passes our per-tenant endpoint to Claude.
 */
export const MCP_BETA_HEADER =
  process.env.ANTHROPIC_MCP_BETA_HEADER ?? "mcp-client-2025-11-20";
