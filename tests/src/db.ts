import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import pg from "pg";

const { Pool } = pg;

const HERE = dirname(fileURLToPath(import.meta.url));
export const MIGRATION_PATH = resolve(
  HERE,
  "../../packages/db/prisma/migrations/0001_init/migration.sql",
);

/**
 * Admin connection — a superuser / BYPASSRLS role. Used ONLY to bootstrap the
 * schema and seed both tenants (mirrors the service-role path that never serves
 * tenant traffic at runtime). Required.
 */
export function adminUrl(): string {
  const url = process.env.TEST_ADMIN_DATABASE_URL;
  if (!url)
    throw new Error(
      "TEST_ADMIN_DATABASE_URL is required for the isolation suite",
    );
  return url;
}

/**
 * Application connection — the RLS-enforced role the runtime uses
 * (NOSUPERUSER, NOBYPASSRLS). Tenant isolation is proven against this role.
 */
export function appUrl(): string {
  const url = process.env.TEST_APP_DATABASE_URL;
  if (!url)
    throw new Error(
      "TEST_APP_DATABASE_URL is required for the isolation suite",
    );
  return url;
}

export function adminPool(): pg.Pool {
  return new Pool({ connectionString: adminUrl() });
}

export function appPool(): pg.Pool {
  return new Pool({ connectionString: appUrl() });
}

/**
 * Bring the test database to a known clean state: fresh public schema, the
 * 0001_init migration applied (pgvector + tables + HNSW/GIN + RLS), the
 * application role created (NOSUPERUSER NOBYPASSRLS) with CRUD grants. Driven
 * entirely by the two env URLs so it is reproducible in CI.
 */
export async function bootstrap(): Promise<void> {
  const app = new URL(appUrl());
  const appRole = decodeURIComponent(app.username);
  const appPassword = decodeURIComponent(app.password);

  const admin = adminPool();
  try {
    // Clean slate. Dropping public also drops the vector extension; the
    // migration recreates it.
    await admin.query("DROP SCHEMA IF EXISTS public CASCADE");
    await admin.query("CREATE SCHEMA public");

    const sql = readFileSync(MIGRATION_PATH, "utf8");
    await admin.query(sql);

    // RLS-enforced application role, fully described by TEST_APP_DATABASE_URL.
    await admin.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${appRole}') THEN
          CREATE ROLE "${appRole}" LOGIN PASSWORD '${appPassword}'
            NOSUPERUSER NOBYPASSRLS NOCREATEDB;
        ELSE
          ALTER ROLE "${appRole}" LOGIN PASSWORD '${appPassword}'
            NOSUPERUSER NOBYPASSRLS NOCREATEDB;
        END IF;
      END $$;
    `);
    await admin.query(`GRANT USAGE ON SCHEMA public TO "${appRole}"`);
    await admin.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO "${appRole}"`,
    );
    await admin.query(
      `GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO "${appRole}"`,
    );
  } finally {
    await admin.end();
  }
}

/**
 * Run `fn` against the app role inside a transaction scoped to `tenantId` via
 * `SET LOCAL app.current_tenant_id` — the exact mechanism withTenant() uses at
 * runtime. Pass `null` to run with NO tenant context (fail-closed check).
 */
export async function asTenant<T>(
  pool: pg.Pool,
  tenantId: string | null,
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (tenantId !== null) {
      await client.query(
        "SELECT set_config('app.current_tenant_id', $1, true)",
        [tenantId],
      );
    }
    const result = await fn(client);
    await client.query("ROLLBACK"); // tests never persist
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
