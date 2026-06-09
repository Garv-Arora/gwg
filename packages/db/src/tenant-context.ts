import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "./client.js";

/**
 * The Postgres session GUC that RLS policies key off of (PRD §14).
 * Set per-transaction with `SET LOCAL` so it never leaks across pooled
 * connections. The RLS policies compare row `"tenantId"` against
 * `current_setting('app.current_tenant_id', true)`.
 */
export const TENANT_GUC = "app.current_tenant_id";

type Tx = Prisma.TransactionClient;

/**
 * Run `fn` inside a transaction scoped to a single tenant.
 *
 * `SET LOCAL` binds the tenant id to the current transaction only, so RLS is
 * enforced for every statement `fn` issues — even raw SQL used for pgvector ANN
 * search. This is the ONLY supported way to read/write tenant-scoped data at
 * runtime; calling the bare client bypasses the GUC and RLS will reject the rows.
 *
 * @example
 *   const chunks = await withTenant(tenantId, (tx) =>
 *     tx.chunk.findMany({ where: { documentId } })
 *   );
 */
export async function withTenant<T>(
  tenantId: string,
  fn: (tx: Tx) => Promise<T>,
  client: PrismaClient = prisma,
): Promise<T> {
  if (!tenantId) throw new Error("withTenant: tenantId is required");
  return client.$transaction(async (tx) => {
    // set_config(name, value, is_local=true) — parameterized to avoid injection.
    await tx.$executeRawUnsafe(
      `SELECT set_config('${TENANT_GUC}', $1, true)`,
      tenantId,
    );
    return fn(tx);
  });
}
