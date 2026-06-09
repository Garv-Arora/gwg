import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { PrismaClient } from "@adaapt/db";
import {
  HashingEmbedder,
  PgVectorStore,
  HeuristicEntityExtractor,
  retrieve,
  groundedAnswer,
  type ChatDeps,
  type RetrievalDeps,
} from "@adaapt/brain";
import { ingestDocument, type IngestDeps } from "@adaapt/ingestion";
import type { TenantContext } from "@adaapt/shared";
import { adminPool, appPool, appUrl, asTenant, bootstrap } from "./db.js";
import { FakeLlm } from "./fakes.js";
import type pg from "pg";

/**
 * MVP vertical slice (PRD Phases 1–2): ingest → entity graph → hybrid retrieval
 * → grounded chat, with all backends as deterministic fakes (hashing embedder,
 * pgvector store, heuristic extractor, fake LLM) so it runs in CI with no keys.
 * Also asserts the new ingest/retrieval surfaces stay tenant-isolated.
 */

const DOC_A = `# Acme pricing policy

Acme Corp charges repeat clients a 15% discount on all retainers.
The VP of Operations at Meridian Health is Dana Lee, our main contact for that account.`;

let prisma: PrismaClient;
let pool: pg.Pool;
const A = "tenant_pipe_A";
const B = "tenant_pipe_B";
const ctxA: TenantContext = {
  tenantId: A,
  actor: "user:test",
  role: "OWNER",
  scopes: null,
};
const ctxB: TenantContext = {
  tenantId: B,
  actor: "user:test",
  role: "OWNER",
  scopes: null,
};

let ingestDeps: IngestDeps;
let retrievalDeps: RetrievalDeps;
let chatDeps: ChatDeps;

beforeAll(async () => {
  await bootstrap();
  const admin = adminPool();
  try {
    for (const id of [A, B]) {
      await admin.query(
        `INSERT INTO "Tenant" (id, slug, name, plan) VALUES ($1, $2, $3, 'OPERATOR')`,
        [id, id, id],
      );
      await admin.query(
        `INSERT INTO "Source" (id, "tenantId", type, status) VALUES ($1, $2, 'UPLOAD', 'CONNECTED')`,
        [`src_${id}`, id],
      );
    }
  } finally {
    await admin.end();
  }

  prisma = new PrismaClient({ datasources: { db: { url: appUrl() } } });
  pool = appPool();
  const embedder = new HashingEmbedder();
  const vectorStore = new PgVectorStore(prisma);
  ingestDeps = {
    prisma,
    embedder,
    vectorStore,
    extractor: new HeuristicEntityExtractor(),
  };
  retrievalDeps = { prisma, embedder, vectorStore };
  chatDeps = { prisma, embedder, vectorStore, llm: new FakeLlm() };
});

afterAll(async () => {
  await prisma?.$disconnect();
  await pool?.end();
});

describe("ingestion pipeline", () => {
  test("ingests a document into chunks + an entity graph", async () => {
    const result = await ingestDocument(ingestDeps, ctxA, {
      sourceId: `src_${A}`,
      title: "Acme pricing",
      mimeType: "text/markdown",
      content: DOC_A,
    });
    expect(result.skipped).toBe(false);
    expect(result.chunks).toBeGreaterThan(0);
    expect(result.entities).toBeGreaterThan(0); // e.g. "Acme Corp", "Meridian Health", "Dana Lee"
  });

  test("re-ingesting identical content is a no-op (idempotent)", async () => {
    const again = await ingestDocument(ingestDeps, ctxA, {
      sourceId: `src_${A}`,
      mimeType: "text/markdown",
      content: DOC_A,
    });
    expect(again.skipped).toBe(true);
  });
});

describe("hybrid retrieval + GraphRAG-lite", () => {
  test("retrieves the grounding passage for a question", async () => {
    const { passages } = await retrieve(retrievalDeps, ctxA, {
      query: "what discount do repeat clients get?",
    });
    expect(passages.length).toBeGreaterThan(0);
    expect(passages.some((p) => p.text.includes("15%"))).toBe(true);
  });

  test("is entity-aware: a query naming an entity returns its graph node", async () => {
    const { entities } = await retrieve(retrievalDeps, ctxA, {
      query: "who is the contact at Meridian Health?",
    });
    expect(entities.some((e) => e.name === "Meridian Health")).toBe(true);
  });
});

describe("grounded chat", () => {
  test("answers with a resolvable citation", async () => {
    const res = await groundedAnswer(chatDeps, ctxA, {
      message: "what discount do repeat clients get?",
    });
    expect(res.answer).toContain("[1]");
    expect(res.citations.length).toBeGreaterThan(0);
    expect(res.citations[0]!.chunkId).toBeTruthy();
    expect(res.conversationId).toBeTruthy();
  });

  test("refuses when the brain has no relevant context", async () => {
    // Tenant B has no documents, so retrieval is empty → refuse, don't invent.
    const res = await groundedAnswer(chatDeps, ctxB, {
      message: "what discount do repeat clients get?",
    });
    expect(res.answer.toLowerCase()).toContain("enough information");
    expect(res.citations).toHaveLength(0);
  });
});

describe("the new ingest/retrieval surfaces stay tenant-isolated (§14)", () => {
  test("tenant B sees zero of tenant A's chunks under RLS", async () => {
    const seenByA = await asTenant(pool, A, async (c) => {
      const r = await c.query(`SELECT count(*)::int AS n FROM "Chunk"`);
      return r.rows[0].n as number;
    });
    const seenByB = await asTenant(pool, B, async (c) => {
      const r = await c.query(`SELECT count(*)::int AS n FROM "Chunk"`);
      return r.rows[0].n as number;
    });
    expect(seenByA).toBeGreaterThan(0);
    expect(seenByB).toBe(0);
  });

  test("vector search for tenant B cannot reach tenant A vectors", async () => {
    const [qvec] = await new HashingEmbedder().embed(["discount"], "query");
    const hits = await new PgVectorStore(prisma).query(B, qvec!, 10);
    expect(hits).toHaveLength(0);
  });
});
