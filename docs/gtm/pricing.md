# Adaapt Brain — Packaging & Pricing

_All dollar figures are directional and still being modeled. Size the exact numbers in discovery. Never quote a fixed price you haven't confirmed with deal desk._

## Pricing philosophy

We charge for **value delivered**, with metrics the buyer can map to outcomes:

- **Per-seat** — people who query the brain via the cited chatbot. Tracks team adoption.
- **Per-connector** — each connected source (Drive, Gmail, Slack, Notion, uploads). Tracks how much of the business the brain actually covers; each connector adds ingestion, scheduled re-sync, and isolation overhead.
- **Grounded-query usage** — volume of grounded, cited answers served (to people _and_ to AI clients via MCP). Tracks the value being consumed and aligns our cost (LLM + retrieval) with their usage.

This trio means a customer pays roughly in proportion to **coverage** (connectors), **reach** (seats), and **consumption** (grounded queries) — and the bill grows as the brain becomes more central, not on day one.

---

## The three tiers

### Solo — _land a single owner_

- **Target buyer:** an individual practice lead, solo consultant, or a small high-pain pod proving the concept.
- **Capabilities:** the company brain on a **small set of connectors**, the cited chatbot, the **gaps & contradictions report**, and the **per-tenant MCP server** so their own AI tools are grounded. Core isolation and RBAC included.
- **Value-metric posture:** low seat count, limited connectors, modest grounded-query allotment.
- **Positioning:** the cheapest way to feel "my AI finally knows my work."

### Operator — _the beachhead team_ (most common landing tier)

- **Target buyer:** the **one high-pain team with a budget owner** — RevOps, Customer Success, Solutions Engineering, a consulting practice, or an agency team.
- **Capabilities:** everything in Solo, plus **more seats and connectors**, higher grounded-query volume, **full RBAC (Owner/Curator/Viewer)**, per-source restriction controls, scheduled re-sync, and the **audit log**. Curate and correct the structured world model.
- **Value-metric posture:** team-sized seats, several connectors, a usage band sized to real daily use.
- **Positioning:** the team's shared, current, cited brain — and the substrate their AI tools plug into.

### Scale — _department-wide / security-led_

- **Target buyer:** a department rolling out across multiple teams, or any buyer where **security and governance gate the deal.**
- **Capabilities:** everything in Operator, plus the highest seat/connector/usage ceilings, the **ZDR routing option**, the **cross-tenant isolation test suite walkthrough** for their security team, the documented deletion/offboarding path, and priority support. (SOC 2 and SSO/SAML are **on the roadmap** — represent honestly; see `security-one-pager.md`.)
- **Value-metric posture:** high coverage and consumption; priced as an annual.
- **Positioning:** the governed knowledge layer the whole department's AI runs on.

---

## The pilot-to-annual motion

1. **Land a paid pilot.** **30–60 days, one team, fixed fee.** We connect their real sources, stand up the brain, deliver the **gaps & contradictions report**, and wire the **per-tenant MCP server** into the AI tools they already use. A paid pilot qualifies the buyer and forces real data in.
2. **Prove value on their data.** Cited insider answers, contradictions found in their own sources, and their existing AI tools suddenly grounded.
3. **Convert to annual.** Move to **Operator** or **Scale**. **The pilot fee credits toward the annual** — so the pilot is a down payment, not a sunk cost.
4. **Expand.** Grow **per-seat** as adoption spreads, **per-connector** as more of the business is ingested, and **grounded-query usage** as the brain becomes the default way people and AI get answers.

---

## Discovery inputs to size a quote

- Number of users who'll query (seats).
- Which and how many sources to connect (connectors).
- Rough grounded-query volume — people + AI clients via MCP.
- Whether **ZDR** or a formal **security review** is required (points to Scale).
- Pilot scope: which single team, which sources, success criteria.

_Hold figures directional until deal desk confirms. Lead with the pilot; let usage define the annual._
