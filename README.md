# Adaapt Brain

> The structured, always-current, executable knowledge layer for a business —
> queryable by humans and, via **MCP**, by any AI client.

Adaapt Brain is a multi-tenant **Company Brain** platform. It ingests a
company's scattered knowledge (docs, email, Slack, CRM notes, wikis), extracts
it into a structured world model, keeps it current, and serves it two ways:

1. **To people** — grounded chat + a Mission Control dashboard.
2. **To any AI** — a per-tenant **MCP server** so Claude.ai, Claude Code,
   Cursor, or our own agents start every session with full company context.

This repository is built strictly in the phase order defined in the PRD (§16).

---

## Status — Phase 0: Foundations ✅

| Area                        | State                                                              |
| --------------------------- | ------------------------------------------------------------------ |
| Monorepo scaffold (PRD §18) | ✅ npm workspaces: `apps/web` + `packages/*`                       |
| Data model (PRD §9)         | ✅ Prisma schema, all entities + the V2 agent scaffold             |
| Migrations                  | ✅ pgvector extension, HNSW ANN index, full-text `tsvector` + GIN  |
| Multi-tenancy (PRD §14)     | ✅ Row-Level Security enabled **and forced** on every tenant table |
| Isolation suite (PRD §14.8) | ✅ 10 tests, run against real Postgres + pgvector + RLS in CI      |
| Model routing (PRD §7.1)    | ✅ Opus 4.8 / Sonnet 4.6 / Haiku 4.5 + Voyage client               |
| CI                          | ✅ build, typecheck, format, isolation suite gating every PR       |

Later phases (ingestion pipeline, grounded chat + retrieval, the per-tenant MCP
server, Mission Control, governance, Stripe billing) build additively on these
seams — see **Build Phases** below.

---

## Architecture

Six layers (PRD §6). Phase 0 lays down Layers 2 & 6 (the Brain + Governance):

```
Layer 5  Interface      Next.js app (Mission Control + grounded chat) · per-tenant MCP server
Layer 4  Agents (V2)    Inbox / Leads / Reporting / Ops — scaffolded only
Layer 3  Orchestration  Inngest (durable ingestion) · Retrieval service (hybrid RAG + rerank)
Layer 2  Knowledge      pgvector embeddings · Entities + Relationships · Documents + Chunks
Layer 1  Integration    Connectors: Gmail · Drive · Slack · Notion · Upload
Layer 6  Governance     RLS · Permissions · Audit log · Eval (cross-cutting)
```

### Tenant isolation (the moat)

Isolation is enforced in the database, not just the app (PRD §14.1):

- Every tenant-scoped table has `tenantId` and an RLS policy keyed off the
  Postgres GUC `app.current_tenant_id`.
- The app connects through an **RLS-enforced role** (NOSUPERUSER, NOBYPASSRLS).
  `withTenant(tenantId, fn)` sets the GUC with `SET LOCAL` inside a transaction,
  so every statement — including raw pgvector ANN queries — is hard-scoped.
- When the GUC is unset, policies reject all rows: **isolation fails closed.**
- `FORCE ROW LEVEL SECURITY` subjects even the table owner to policy; only a
  superuser / BYPASSRLS role (used solely for migrations + seeding) is exempt.

The mandatory isolation suite (`tests/`) proves cross-tenant reads, writes, and
MCP-token resolution are all denied.

---

## Repository layout (PRD §18)

```
adaapt-brain/
├─ apps/
│  └─ web/                 # Next.js 15 app (dashboard + chat + API routes)
├─ packages/
│  ├─ db/                  # Prisma schema, migrations (pgvector + RLS), client, withTenant
│  ├─ shared/              # Zod schemas, TenantContext, audit, plan limits
│  ├─ llm/                 # Claude model routing (§7.1) + Voyage embeddings/rerank
│  ├─ ingestion/           # Layer 1 connectors + Inngest pipeline (Phase 1)
│  ├─ brain/               # entity extraction, layer assembly, retrieval (Phase 1/2)
│  └─ mcp-server/          # per-tenant MCP server over Streamable HTTP (Phase 3)
├─ tests/                  # multi-tenant isolation suite (mandatory)
└─ .github/workflows/ci.yml
```

## Tech stack (PRD §7)

TypeScript (strict) · Next.js 15 / React 19 · Supabase (Postgres 16 + pgvector)
· Prisma · Supabase Auth + RLS · Inngest · Anthropic Claude API · Voyage AI
embeddings + rerank · MCP TypeScript SDK · Stripe · Langfuse.

---

## Local development

### Prerequisites

- Node.js ≥ 20
- PostgreSQL 16 with the **pgvector** extension

### Setup

```bash
npm install
cp .env.example .env            # fill in DATABASE_URL / DIRECT_URL (Supabase)

npm run db:generate             # generate the Prisma client
npm run db:migrate              # apply migrations (pgvector + tables + RLS)
npm run build                   # build packages
npm run typecheck
```

### Run the multi-tenant isolation suite

The suite bootstraps a clean schema, seeds two tenants, and asserts isolation
against the RLS-enforced role. It needs a Postgres-with-pgvector and two URLs:

```bash
export TEST_ADMIN_DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/adaapt_test"
export TEST_APP_DATABASE_URL="postgresql://adaapt_app:app_secret@127.0.0.1:5432/adaapt_test"
npm test
```

- `TEST_ADMIN_DATABASE_URL` — a superuser/BYPASSRLS role used only to apply the
  migration and seed (mirrors the service-role path, which never serves tenant
  traffic).
- `TEST_APP_DATABASE_URL` — the RLS-enforced application role; isolation is
  proven against it. The suite creates this role automatically from the URL.

CI runs the same suite against `pgvector/pgvector:pg16` on every push and PR.

---

## Build phases (PRD §16)

- **Phase 0 — Foundations** ✅ schema, pgvector + RLS, isolation suite, CI.
- **Phase 1 — Ingest & Brain** — connectors (Upload + Gmail first), the Inngest
  pipeline, embeddings, entity extraction, the three-layer brain + gaps report.
- **Phase 2 — Consume the Brain** — grounded chat with citations, hybrid
  retrieval + rerank, Langfuse eval harness.
- **Phase 3 — MCP (V1 gate)** — the per-tenant MCP server, token
  issuance/scoping/revocation, all three consumption modes.
- **Phase 4 — Control & Monetize** — Mission Control, governance/audit, Stripe
  three-tier billing. → ship V1.
- **Phase 5 — Agents (V2)** — live agents over the brain (scaffolded here).

## Open product decisions (PRD §21)

Tracked, not yet resolved (none block Phase 0): ZDR for regulated tenants;
exact price points & query caps; final product name; knowledge-graph timing;
data-residency region. The first-two-connectors default is **Upload + Gmail**.
