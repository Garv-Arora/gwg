import type { TenantContext } from "@adaapt/shared";

/**
 * Resolve the request's tenant context (PRD §14.2). V1 MVP uses an
 * `x-tenant-id` header so the ingest/chat slice is demoable end-to-end; this is
 * replaced by Supabase Auth + Membership lookup (real RBAC) in Phase 1/4. The
 * resolved context is threaded into withTenant() so RLS scopes every query.
 */
export function tenantFromRequest(req: Request): TenantContext | null {
  const tenantId = req.headers.get("x-tenant-id");
  if (!tenantId) return null;
  return {
    tenantId,
    actor: "user:dev",
    role: "OWNER",
    scopes: null, // human/web actor (not an MCP token)
  };
}
