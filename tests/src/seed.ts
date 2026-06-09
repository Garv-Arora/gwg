import type pg from "pg";

/**
 * Seed two fully-populated tenants (A and B) across every tenant-scoped surface,
 * using the admin (BYPASSRLS) connection. The isolation tests then prove the app
 * role can never see across the A/B boundary.
 */
export interface SeededTenant {
  id: string;
  slug: string;
  docId: string;
  chunkId: string;
  entityId: string;
  conversationId: string;
  messageId: string;
  mcpTokenHash: string;
}

async function seedOne(admin: pg.Pool, key: string): Promise<SeededTenant> {
  const t: SeededTenant = {
    id: `tenant_${key}`,
    slug: `tenant-${key}`,
    docId: `doc_${key}`,
    chunkId: `chunk_${key}`,
    entityId: `entity_${key}`,
    conversationId: `conv_${key}`,
    messageId: `msg_${key}`,
    mcpTokenHash: `tokenhash_${key}`,
  };

  await admin.query(
    `INSERT INTO "Tenant" (id, slug, name, plan) VALUES ($1, $2, $3, 'OPERATOR')`,
    [t.id, t.slug, `Tenant ${key}`],
  );
  await admin.query(
    `INSERT INTO "Source" (id, "tenantId", type, status) VALUES ($1, $2, 'UPLOAD', 'CONNECTED')`,
    [`src_${key}`, t.id],
  );
  await admin.query(
    `INSERT INTO "Document" (id, "tenantId", "sourceId", title, "rawText") VALUES ($1, $2, $3, $4, $5)`,
    [
      t.docId,
      t.id,
      `src_${key}`,
      `Secret doc for ${key}`,
      `confidential body ${key}`,
    ],
  );
  await admin.query(
    `INSERT INTO "Chunk" (id, "tenantId", "documentId", ordinal, text) VALUES ($1, $2, $3, 0, $4)`,
    [t.chunkId, t.id, t.docId, `chunk text only ${key} should ever read`],
  );
  await admin.query(
    `INSERT INTO "Entity" (id, "tenantId", type, name, "updatedAt") VALUES ($1, $2, 'CLIENT', $3, now())`,
    [t.entityId, t.id, `Meridian-${key}`],
  );
  await admin.query(
    `INSERT INTO "Conversation" (id, "tenantId", channel) VALUES ($1, $2, 'web')`,
    [t.conversationId, t.id],
  );
  await admin.query(
    `INSERT INTO "Message" (id, "conversationId", role, content) VALUES ($1, $2, 'user', $3)`,
    [t.messageId, t.conversationId, `private question from ${key}`],
  );
  await admin.query(
    `INSERT INTO "McpToken" (id, "tenantId", "tokenHash", scopes) VALUES ($1, $2, $3, $4)`,
    [`mcptok_${key}`, t.id, t.mcpTokenHash, ["search_brain"]],
  );
  await admin.query(
    `INSERT INTO "AuditLog" (id, "tenantId", actor, action) VALUES ($1, $2, $3, 'brain.query')`,
    [`audit_${key}`, t.id, `user:${key}`],
  );

  return t;
}

export async function seedTenants(
  admin: pg.Pool,
): Promise<{ a: SeededTenant; b: SeededTenant }> {
  const a = await seedOne(admin, "A");
  const b = await seedOne(admin, "B");
  return { a, b };
}
