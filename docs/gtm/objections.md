# Adaapt Brain — Objection-Handling Playbook

For each objection: the **real concern** underneath it, then a **concise, truthful response** grounded in what the product actually does. Don't over-claim. If you don't know, say you'll confirm.

---

## "We already have Glean / Microsoft Copilot."

**Concern:** "We've already bought an enterprise-search / AI-assistant tool. Why add another?"

**Response:** Those are chatbots you go _to_. Adaapt is the substrate your AI tools plug _into_ — it's MCP-first, so Claude, Cursor, and your own agents start every session already knowing your business, without anyone switching apps. Two more differences that matter: we build a **structured, editable world model** (a knowledge graph of entities and relationships you can inspect and correct), not just chat over a flat document pile; and we surface a **gaps & contradictions report** showing where your own sources disagree — something a search box won't tell you. Many teams run us _alongside_ an assistant; we're the grounded knowledge layer underneath.

---

## "Security — where does our data actually go?"

**Concern:** "Are you safe to put our knowledge into? Could it leak to another customer or get used to train a model?"

**Response:** This is where we're strongest, so let's go deep. Tenant isolation is enforced at the **database layer with PostgreSQL Row-Level Security** — not just app-side filters — and vectors are stored one **namespace per tenant**. We run an **automated cross-tenant isolation test suite on every change**, and **we'll hand it to your security team as evidence**. Add RBAC (Owner/Curator/Viewer), per-source restrictions, a full audit log, encryption at rest, OAuth tokens stored encrypted as references, and a documented deletion/offboarding path. For strict needs, there's a **ZDR option** that routes AI consumption internally. We'll also be straight with you: **SOC 2 and SSO/SAML are on the roadmap, not certified yet** — see the security one-pager.

---

## "Our data is a mess — this won't work on us."

**Concern:** "Our knowledge is scattered, inconsistent, and out of date. Garbage in, garbage out."

**Response:** That's exactly the condition this is built for — and the mess is the _first_ thing we turn into value. The **gaps & contradictions report** surfaces where your sources disagree, so consolidation pays off before you even fully trust the answers. We extract a structured world model that you can **curate and correct**, and the brain **re-syncs on a schedule** so it stays current instead of rotting. You don't clean up first and then adopt us; adopting us _is_ how you find and fix the mess.

---

## "Why not just build this ourselves?"

**Concern:** "We have engineers. This looks like RAG plus a database — can't we DIY?"

**Response:** You could prototype "chat over docs" in a weekend. The hard parts are the ones that take quarters: **hard multi-tenant isolation at the DB layer with a continuously-running cross-tenant test suite**, hybrid retrieval (vector + keyword) with reranking that actually grounds and cites, knowledge-graph extraction, scheduled re-sync that keeps the model current, connector auth/encryption, RBAC, audit logging, a deletion path, and a per-tenant MCP server. That's a roadmap, ongoing maintenance, and security liability — not a feature. We let your team get the outcome now and keep their build budget for what's differentiated to your business.

---

## "Why not just use ChatGPT / Claude directly?"

**Concern:** "Our team already uses these. Isn't that enough?"

**Response:** Those models know the internet; they don't know _your_ business — which is why your team re-pastes the same context all day, and why a new hire still has to ask three people. Adaapt gives those exact tools your context **automatically**, via the per-tenant MCP server: same Claude or Cursor your team already uses, now grounded in your knowledge with citations, every session, no copy-paste. We don't replace your AI — we make it actually know your company.

---

## "What about hallucinations? We can't trust AI answers."

**Concern:** "If it makes things up confidently, it's worse than useless."

**Response:** Right, and that's why we built around **grounding**, not vibes. Answers come from **GraphRAG-lite** — your knowledge graph plus hybrid retrieval (vector + keyword) plus reranking — and every answer **cites its sources** so a user can click through and verify. And note the trust ladder: even before you fully rely on answers, the **gaps & contradictions report** delivers value by showing you where your _own sources_ conflict. You build trust by checking citations on real questions — which is exactly what we do live in the demo.

---

## "It's too expensive / what's the price?"

**Concern:** "Is this worth it, and is the cost predictable?"

**Response:** We start with a **paid pilot — 30 to 60 days, one team, fixed fee** — so you prove value on your own data before any annual commitment, and the **pilot fee credits toward the annual.** Pricing then scales with the value you actually use: **per-seat + per-connector + grounded-query usage**, across three tiers (Solo / Operator / Scale). Exact figures depend on your team size and source count — let's size it in discovery. The thing to weigh it against: hours lost re-explaining context, and knowledge that walks out the door when people leave. (See `pricing.md`.)
