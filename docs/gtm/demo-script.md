# Adaapt Brain — 15-Minute Live Demo Runbook

**Goal of the demo:** two undeniable "aha" moments — (1) an _insider-only_ answer **with citations**, and (2) the **gaps & contradictions report** finding real disagreements in _their own_ sources — then close on a paid pilot.

**Principle:** demo on _their_ data, live. A canned demo proves nothing. Connecting one of their real sources on the call is the whole point.

---

## Pre-demo checklist (do this before the call)

- [ ] Confirm the attendee can authorize a connector, or has someone on the call who can. (If not, fall back: a low-sensitivity shared Drive folder or a Notion export.)
- [ ] Confirm which **one** source you'll connect live — a Drive folder or a single Slack channel is ideal (fast to sync, rich enough to be interesting).
- [ ] Have **2–3 insider-only questions** drafted from discovery — things a generic AI could never answer (e.g. "What's our current standard discount for multi-year deals?", "Who owns the onboarding runbook for enterprise accounts?").
- [ ] A clean tenant provisioned and tested; verify isolation namespace is fresh.
- [ ] Claude Desktop **or** Cursor open and ready, with the MCP config snippet pre-staged so you only paste the per-tenant token.
- [ ] A backup pre-loaded demo tenant ready in another tab in case live sync is slow or the network drops.
- [ ] Screen-share tested; notifications silenced.

---

## Minute-by-minute flow (15 min)

### 0:00–2:00 — Frame the problem (no slides)

"Quick frame, then we go live on your data. Today, every time your team uses AI, they re-paste the same context — pricing, process, who owns what. And when someone leaves, that knowledge walks. We're going to fix that in the next ten minutes on your actual data."
Ask: _"What's the one question a new hire always has to ask three people to answer?"_ — capture it; you'll ask the brain that question live.

### 2:00–5:00 — Connect their source live

Connect the agreed Drive folder + one Slack channel via OAuth. Narrate while it syncs:

- "We're pulling your content, extracting entities and relationships into a knowledge graph, and embedding the rest — isolated to your tenant."
- Drop the trust line: "Tokens are stored encrypted as references. Your data lives in your own isolated namespace, enforced at the database layer, not just in app code. More on that for your security team after."

### 5:00–8:00 — Ask the insider-only question (AHA #1)

Ask the question they gave you at 2:00, plus one you prepped.

- Read the answer, then **click into the citations.** "Notice it's not guessing — it's pointing at _your_ doc, _your_ Slack message. This is grounded retrieval: knowledge graph plus hybrid vector-and-keyword search plus reranking. If it can't ground it, it tells you instead of making it up."
- **Beat:** "A generic ChatGPT or Copilot session has no idea this exists. This is the difference between an AI that knows the internet and an AI that knows _your business_."

### 8:00–11:00 — The gaps & contradictions report (AHA #2)

Open the gaps report.

- "When we consolidate everything, we also surface where your own sources _disagree_." Find a real one — a price, an owner, a process step listed differently in two places.
- **Beat:** "You don't even have to fully trust the answers yet to get value here. We just showed you a contradiction in your own knowledge that's quietly costing you. This is usually where the room goes quiet."

### 11:00–14:00 — Plug the MCP server into their AI (AHA #3 — the strategic one)

Paste the per-tenant MCP token into Claude Desktop or Cursor.

- Ask Claude/Cursor the same insider question — it now answers _with your company context, inside the tool they already use._
- **Beat:** "This is the real unlock. We're not asking anyone to switch to a new chatbot. Adaapt becomes the substrate every AI tool plugs into. Your team keeps using Claude, Cursor, their own agents — now those already know your business, every session. And the token is scoped and revocable."

### 14:00–15:00 — Close on the pilot

"What you just saw on a few minutes of data — imagine it on everything. Here's how we'd start: a paid pilot, 30 to 60 days, your one team, fixed fee. We connect your real sources, deliver the full gaps report, and wire the MCP server into your stack. The pilot fee credits toward an annual. Who else needs to be in the room to green-light a pilot?"

---

## The "aha" beats (memorize these three)

1. **Cited insider answer** — "It knows _your_ business, and it shows its work."
2. **Gaps report** — "It found a contradiction in your own knowledge you didn't know was there."
3. **MCP into their AI** — "It's the substrate, not another app. Every AI tool you use now knows your business."

---

## When the demo goes sideways

- **Live sync is slow / network drops** → switch to the pre-loaded backup tenant: "Let me show you on a tenant that's already synced so we don't watch a progress bar." Never let dead air kill momentum.
- **They can't authorize a connector** → use the low-sensitivity Drive folder or a Notion export you pre-arranged; if even that's blocked, run the backup tenant and book a follow-up to connect their data.
- **The insider answer is weak or wrong** → that's a feature, not a save-it lie. "Good — this shows the limits of what we've ingested so far. Notice it didn't fabricate; it grounds or it abstains. With the full pilot corpus, this fills in." Pivot to the gaps report, which lands regardless.
- **No real contradiction surfaces** → pivot to coverage: "Clean sources — that's rare. The value for you is consolidation and the MCP substrate." Don't manufacture a fake gap.
- **Security questions dominate** → don't wing it. "Great questions — this is exactly where we're strong. Let me get you the security one-pager and our cross-tenant isolation test suite to hand to your reviewer." Book a security-focused follow-up.
- **"Can it do X?" you're unsure about** → "I won't guess — I'll confirm and follow up by end of day." Honesty protects the deal.
