import { z } from "zod";

/** Roles within a tenant workspace (PRD §9 / §10 M1). */
export const RoleSchema = z.enum(["OWNER", "CURATOR", "VIEWER"]);
export type Role = z.infer<typeof RoleSchema>;

/**
 * The resolved actor + tenant for a request. Produced by auth (web) or by MCP
 * token resolution (PRD §8.3, §14.2), and threaded into withTenant() so RLS is
 * scoped correctly. `actor` is "user:<id>" or "mcp:<tokenId>" for the audit log.
 */
export interface TenantContext {
  tenantId: string;
  actor: string;
  role: Role | null;
  /** MCP tool allowlist when the actor is an MCP token; null for human actors. */
  scopes: string[] | null;
}

/** Permission gates (PRD §10 M1/M8). VIEWER cannot mutate sources or permissions. */
export function canConnectSources(role: Role | null): boolean {
  return role === "OWNER" || role === "CURATOR";
}

export function canChangePermissions(role: Role | null): boolean {
  return role === "OWNER";
}

export function canEditBrain(role: Role | null): boolean {
  return role === "OWNER" || role === "CURATOR";
}
