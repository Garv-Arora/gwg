import type { Prisma } from "@adaapt/db";
import type { TenantContext } from "./tenant.js";

/**
 * Privileged actions that MUST be audited (PRD §9 AuditLog, §14.6).
 * Keep this list aligned with the actions written across the app.
 */
export type AuditAction =
  | "source.connect"
  | "source.disconnect"
  | "source.sync"
  | "brain.query"
  | "brain.edit"
  | "mcp.call"
  | "mcp.token.create"
  | "mcp.token.revoke"
  | "mcp.auth.denied"
  | "permission.change"
  | "tenant.purge";

export interface AuditEntry {
  action: AuditAction;
  target?: string;
  metadata?: Prisma.InputJsonValue;
}

/**
 * Write an audit row, scoped to the actor's tenant. Pass the same transaction
 * client returned by withTenant() so the insert is RLS-scoped and atomic with
 * the action it records.
 *
 * Never log secrets/tokens here (PRD §14.3/§14.4) — callers must pass only
 * non-sensitive metadata.
 */
export async function writeAudit(
  tx: Prisma.TransactionClient,
  ctx: TenantContext,
  entry: AuditEntry,
): Promise<void> {
  await tx.auditLog.create({
    data: {
      tenantId: ctx.tenantId,
      actor: ctx.actor,
      action: entry.action,
      target: entry.target ?? null,
      metadata: entry.metadata ?? undefined,
    },
  });
}
