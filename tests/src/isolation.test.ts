import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type pg from "pg";
import { appPool, asTenant, bootstrap } from "./db.js";
import { seedTenants, type SeededTenant } from "./seed.js";
import { adminPool } from "./db.js";

/**
 * Multi-tenant isolation suite (PRD §14.8) — MANDATORY, must pass on every PR.
 *
 * "A cross-tenant leak is an extinction-level bug" (§5). These tests attempt
 * cross-tenant reads and writes via every surface against the RLS-enforced
 * application role and assert denial. Isolation is enforced by Row-Level
 * Security in the database (§14.1), not merely by application filters.
 */

let app: pg.Pool;
let A: SeededTenant;
let B: SeededTenant;

beforeAll(async () => {
  await bootstrap();
  const admin = adminPool();
  try {
    const seeded = await seedTenants(admin);
    A = seeded.a;
    B = seeded.b;
  } finally {
    await admin.end();
  }
  app = appPool();
});

afterAll(async () => {
  await app?.end();
});

/** Count rows in `table` visible to the app role under the given tenant ctx. */
async function visibleCount(
  tenantId: string | null,
  table: string,
): Promise<number> {
  return asTenant(app, tenantId, async (client) => {
    const r = await client.query(`SELECT count(*)::int AS n FROM "${table}"`);
    return r.rows[0].n as number;
  });
}

const TENANT_TABLES = [
  "Tenant",
  "Source",
  "Document",
  "Chunk",
  "Entity",
  "Conversation",
  "Message",
  "McpToken",
  "AuditLog",
] as const;

describe("RLS scopes every tenant table to the active tenant", () => {
  test("tenant A sees exactly its own rows and none of tenant B's", async () => {
    for (const table of TENANT_TABLES) {
      const seenAsA = await visibleCount(A.id, table);
      const seenAsB = await visibleCount(B.id, table);
      // Each tenant seeds exactly one row per table.
      expect(seenAsA, `${table} visible to A`).toBe(1);
      expect(seenAsB, `${table} visible to B`).toBe(1);
    }
  });

  test("tenant A cannot read a known tenant B row by id (API/retrieval surface)", async () => {
    const rows = await asTenant(app, A.id, async (client) => {
      const r = await client.query(`SELECT id FROM "Document" WHERE id = $1`, [
        B.docId,
      ]);
      return r.rows;
    });
    expect(rows).toHaveLength(0);
  });

  test("tenant A cannot read tenant B chunks even knowing their ids (retrieval)", async () => {
    const rows = await asTenant(app, A.id, async (client) => {
      const r = await client.query(`SELECT id FROM "Chunk" WHERE id = $1`, [
        B.chunkId,
      ]);
      return r.rows;
    });
    expect(rows).toHaveLength(0);
  });

  test("tenant A cannot read tenant B messages (transitive RLS via Conversation)", async () => {
    const rows = await asTenant(app, A.id, async (client) => {
      const r = await client.query(`SELECT id FROM "Message" WHERE id = $1`, [
        B.messageId,
      ]);
      return r.rows;
    });
    expect(rows).toHaveLength(0);
  });
});

describe("MCP token resolution stays within the resolved tenant (§8.3, §14.2)", () => {
  test("a token hash resolves to exactly one tenant, and that scope sees only its data", async () => {
    // Step 1 (server-side, pre-scope): resolve the presented token hash → tenantId.
    const admin = adminPool();
    let resolvedTenant: string;
    try {
      const r = await admin.query(
        `SELECT "tenantId" FROM "McpToken" WHERE "tokenHash" = $1 AND "revokedAt" IS NULL`,
        [B.mcpTokenHash],
      );
      expect(r.rows).toHaveLength(1);
      resolvedTenant = r.rows[0].tenantId as string;
    } finally {
      await admin.end();
    }
    expect(resolvedTenant).toBe(B.id);

    // Step 2: scoped retrieval under that tenant sees B's data, never A's.
    const docs = await asTenant(app, resolvedTenant, async (client) => {
      const r = await client.query(`SELECT id, "tenantId" FROM "Document"`);
      return r.rows;
    });
    expect(docs).toHaveLength(1);
    expect(docs[0].tenantId).toBe(B.id);
  });

  test("presenting tenant B's id cannot reach tenant A data", async () => {
    const leaked = await asTenant(app, B.id, async (client) => {
      const r = await client.query(`SELECT id FROM "Document" WHERE id = $1`, [
        A.docId,
      ]);
      return r.rows;
    });
    expect(leaked).toHaveLength(0);
  });
});

describe("RLS fails closed", () => {
  test("with no tenant context, the app role sees zero rows everywhere", async () => {
    for (const table of TENANT_TABLES) {
      const n = await visibleCount(null, table);
      expect(n, `${table} with no tenant GUC`).toBe(0);
    }
  });
});

describe("WITH CHECK blocks cross-tenant writes", () => {
  test("tenant A cannot insert a row tagged for tenant B", async () => {
    await expect(
      asTenant(app, A.id, async (client) => {
        await client.query(
          `INSERT INTO "Entity" (id, "tenantId", type, name, "updatedAt")
           VALUES ($1, $2, 'OTHER', $3, now())`,
          ["entity_injected", B.id, "smuggled"],
        );
      }),
    ).rejects.toThrow();
  });

  test("tenant A cannot reassign its own row to tenant B (UPDATE)", async () => {
    await expect(
      asTenant(app, A.id, async (client) => {
        await client.query(
          `UPDATE "Entity" SET "tenantId" = $1 WHERE id = $2`,
          [B.id, A.entityId],
        );
      }),
    ).rejects.toThrow();
  });
});

describe("the application role is genuinely RLS-constrained", () => {
  test("it is neither superuser nor BYPASSRLS", async () => {
    const r = await app.query(
      `SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user`,
    );
    expect(r.rows[0].rolsuper).toBe(false);
    expect(r.rows[0].rolbypassrls).toBe(false);
  });
});
