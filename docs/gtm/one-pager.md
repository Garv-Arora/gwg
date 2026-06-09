# Adaapt Brain — The Company Brain Your AI Is Missing

## The problem

Your company's operating knowledge is scattered across Drive, Gmail, Slack, Notion, and people's heads. So every time someone uses AI, they re-paste the same context — pricing, process, who owns what, what we decided and why. And when a person leaves, their knowledge leaves with them.

Generic "chat over your docs" tools don't fix this. They're one more place to go, they answer from a flat pile of files, and they can't be the thing your other AI tools build on.

## What it is

**Adaapt Brain is a Company Brain.** It ingests your scattered knowledge, extracts it into a **structured, current world model** — entities and relationships (a knowledge graph) plus document chunks and embeddings — and serves it two ways:

1. **To people** — a grounded chatbot that answers company-specific questions **with citations**.
2. **To any AI** — a **per-tenant MCP server** so Claude, Claude Code, Cursor, or your own agents start every session already knowing your business.

It stays current via scheduled re-sync, so the brain doesn't rot.

## How it works

1. **Connect** your sources — Google Drive, Gmail, Slack, Notion, or direct file uploads. OAuth tokens are stored encrypted as references, never in plaintext.
2. **Structure** — Claude (Opus for heavy structuring) extracts entities and relationships into a knowledge graph; content is chunked and embedded (Voyage AI), stored in an isolated per-tenant namespace.
3. **Ground & retrieve** — "GraphRAG-lite": the knowledge graph plus hybrid retrieval (vector + keyword) plus reranking, so every answer is grounded and cites its sources.
4. **Serve** — people ask via the cited chatbot; AI clients connect via the per-tenant MCP server.
5. **Keep current** — scheduled re-sync pulls in changes; you curate and correct the world model over time.

## Why Adaapt (the three differentiators)

- **MCP-first substrate, not another chatbot.** Adaapt is the layer every AI plugs into. Your team keeps using Claude, Cursor, and their own agents — now those tools already know your business. You're not asking anyone to switch apps.
- **A structured, editable world model.** Not a flat document pile. A knowledge graph of entities and relationships you can inspect and correct — which is also why answers are grounded and citeable.
- **The gaps & contradictions report.** Consolidating your knowledge surfaces where your own sources disagree — the website says one price, the sales deck another, Notion a third. This delivers value before you fully trust the answers, and it's a problem nobody else even shows you.

## Security posture (built for the buyer's security team)

- **Hard multi-tenant isolation at the database layer** via PostgreSQL Row-Level Security — not just app-layer filters.
- **An automated cross-tenant isolation test suite** that runs on every change. We hand it to your security team as evidence.
- **Role-based access control** (Owner / Curator / Viewer), per-source restriction controls, and a full **audit log** of privileged actions.
- **A documented data-deletion / offboarding path**, and an option to **route AI consumption internally for zero-data-retention (ZDR)** needs.

(See `security-one-pager.md` for the reviewer-ready detail, including an honest compliance roadmap.)

## Who it's for

A single high-pain team with a budget owner: a **professional-services firm or agency**, or **one department** — RevOps, Customer Success, Solutions Engineering, a consulting practice — inside a 200–2,000-employee company, where operating knowledge is fragmented and tribal.

## The pilot offer

A **paid pilot: 30–60 days, one team, fixed fee.** We connect your real sources, stand up your brain, deliver your gaps & contradictions report, and wire the MCP server into the AI tools you already use. **The pilot fee credits toward an annual.**

## Call to action

Book a **15-minute live demo**. We'll connect a source of yours on the call, ask an insider-only question, and show you contradictions in your own knowledge — before you've committed to anything.

**→ [Book the demo]**
