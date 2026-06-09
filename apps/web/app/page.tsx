export default function Home() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "64px 24px" }}>
      <h1 style={{ fontSize: 40, marginBottom: 8 }}>Adaapt Brain</h1>
      <p style={{ fontSize: 18, color: "#9aa0a6", marginTop: 0 }}>
        The structured, always-current, executable knowledge layer for a
        business — queryable by humans and, via MCP, by any AI client.
      </p>
      <p style={{ color: "#9aa0a6" }}>
        Phase 0 — Foundations. Data model, pgvector + RLS migrations, and the
        multi-tenant isolation suite are in place. Mission Control, grounded
        chat, and the per-tenant MCP server land in later phases.
      </p>
    </main>
  );
}
