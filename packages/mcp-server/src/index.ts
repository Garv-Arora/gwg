import { McpToolName } from "@adaapt/shared";

/**
 * @adaapt/mcp-server — the per-tenant MCP server (PRD §8), the core
 * differentiator. Built in Phase 3 (V1 release gate) over Streamable HTTP with
 * the MCP TypeScript SDK, served from our app at:
 *
 *   {MCP_BASE_URL}/t/{tenantSlug}/mcp
 *
 * secured by a tenant-scoped bearer token (hashed at rest, §14.4). Token →
 * tenantId resolution happens server-side; retrieval is hard-scoped via
 * withTenant() so cross-tenant access is impossible by construction (§8.3, §14.2).
 *
 * Every capability is a TOOL (the Claude API MCP connector supports tool calls
 * only — §8). The tool surface (§8.1):
 */
export const MCP_TOOLS = McpToolName.options;

/** Canonical per-tenant MCP endpoint path. */
export function mcpEndpoint(baseUrl: string, tenantSlug: string): string {
  return `${baseUrl.replace(/\/$/, "")}/t/${tenantSlug}/mcp`;
}
