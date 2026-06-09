# Adaapt Brain — Security & Data Handling Overview

_For the prospect's IT / security reviewer. This document describes how Adaapt Brain isolates tenants, controls access, handles data, and governs AI consumption — and is honest about what is shipped today vs. on the roadmap._

---

## 1. Multi-tenant isolation (the core control)

- **Database-layer enforcement.** Tenant isolation is enforced with **PostgreSQL Row-Level Security (RLS)** — at the database, not merely as application-layer filters. Every row is bound to a tenant, and the database itself refuses cross-tenant reads. This means an application bug cannot, on its own, leak one tenant's data to another.
- **Isolated vector storage.** Embeddings live in Turbopuffer with **one namespace per tenant**, so retrieval can't cross tenant boundaries.
- **Automated cross-tenant isolation test suite.** A dedicated test suite continuously attempts cross-tenant access and asserts it fails. It runs **on every change**, so isolation is verified continuously, not assumed. **We can walk your security team through this suite as evidence** of the control working.

## 2. Access control & accountability

- **Role-based access control (RBAC):** **Owner / Curator / Viewer** roles scope what each user can see and do.
- **Per-source restriction controls:** restrict which connected sources feed the brain and who can query them.
- **Audit log:** privileged actions are recorded in a full audit log for after-the-fact review and accountability.

## 3. Data handling

- **Encryption at rest** for stored data.
- **OAuth tokens** for connected sources (Drive, Gmail, Slack, Notion) are **stored encrypted as references** — not in plaintext — and are used to fetch content under the scopes you grant.
- **PII handling:** the brain ingests only the sources you connect and the access you grant. Use **per-source restriction controls** and RBAC to keep sensitive sources out of scope. Content is retrievable only within the owning tenant.
- **Deletion & offboarding:** there is a **documented data-deletion / offboarding path** to remove a tenant's data, disconnect sources, and revoke access on exit.

## 4. AI data handling & zero-data-retention (ZDR) option

- **Models in use:** Anthropic **Claude** (Opus for heavy structuring, Sonnet for chat, Haiku for cheap background tasks); embeddings and reranking via **Voyage AI**. Vector storage via Turbopuffer.
- **Grounding, not training-on-your-data:** the product uses your data to _ground and retrieve answers with citations_. Answers are generated against your retrieved content at query time.
- **ZDR option:** for stricter requirements, there is an option to **route AI consumption internally for zero-data-retention**, so content used for generation is not retained downstream. Discuss your specific ZDR requirements with us during the security review.

## 5. Per-tenant MCP token scoping & revocation

- Each tenant gets its **own MCP server endpoint**; AI clients (Claude, Claude Code, Cursor, your own agents) connect with a **per-tenant token**.
- Tokens are **scoped to a single tenant** and **revocable** — if a token is compromised or a contractor offboards, revoke it and the access is cut without affecting other tenants.
- Because isolation is enforced at the database layer, a token can only ever reach its own tenant's data.

## 6. Compliance roadmap (stated honestly)

We do not claim certifications we don't hold. Current status:

| Item                                              | Status                                               |
| ------------------------------------------------- | ---------------------------------------------------- |
| PostgreSQL RLS tenant isolation                   | **Shipped**                                          |
| Automated cross-tenant isolation test suite       | **Shipped** (available for review)                   |
| RBAC (Owner/Curator/Viewer)                       | **Shipped**                                          |
| Audit log of privileged actions                   | **Shipped**                                          |
| Encryption at rest; encrypted OAuth token storage | **Shipped**                                          |
| Documented deletion / offboarding path            | **Shipped**                                          |
| ZDR routing option                                | **Available — scope with us**                        |
| **SOC 2**                                         | **On the roadmap / in progress** — not yet certified |
| **SSO / SAML**                                    | **On the roadmap / in progress**                     |

If SOC 2 or SSO/SAML is a hard gate for you today, tell us — we'd rather scope timing honestly than overstate where we are.

## 7. What to ask us in the review

- A walkthrough of the cross-tenant isolation test suite.
- Your specific ZDR / data-residency requirements.
- Your deletion/offboarding SLA expectations.
- Connector scopes you intend to grant, and which sources to restrict.

**Contact:** {{security contact / email}}
