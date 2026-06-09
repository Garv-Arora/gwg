import { PrismaClient } from "@prisma/client";

/**
 * Singleton Prisma client.
 *
 * At runtime the app connects through `DATABASE_URL`, which MUST point at an
 * RLS-enforced application role (NOSUPERUSER, no BYPASSRLS). Row-Level Security
 * (PRD §14) is the first line of tenant isolation; app-layer `tenantId` filters
 * are the second. Never connect the runtime through a superuser/service role.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export { PrismaClient } from "@prisma/client";
export * from "@prisma/client";
