"use client";

import { useState } from "react";

interface Citation {
  chunkId: string;
  documentId: string;
  uri?: string | null;
}

export default function ChatPage() {
  const [tenantId, setTenantId] = useState("");
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("");
  const [citations, setCitations] = useState<Citation[]>([]);
  const [loading, setLoading] = useState(false);

  async function ask() {
    setLoading(true);
    setAnswer("");
    setCitations([]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-tenant-id": tenantId,
        },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      setAnswer(data.answer ?? data.error ?? "(no response)");
      setCitations(data.citations ?? []);
    } finally {
      setLoading(false);
    }
  }

  const input: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    background: "#11141b",
    color: "#e8eaed",
    border: "1px solid #232733",
    borderRadius: 8,
    marginBottom: 12,
  };

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px" }}>
      <h1 style={{ fontSize: 28 }}>Grounded chat</h1>
      <p style={{ color: "#9aa0a6", marginTop: 0 }}>
        Ask the brain. Answers are synthesized from retrieved context only and
        cite their sources — or admit they don&apos;t know.
      </p>
      <input
        style={input}
        placeholder="x-tenant-id"
        value={tenantId}
        onChange={(e) => setTenantId(e.target.value)}
      />
      <textarea
        style={{ ...input, minHeight: 80 }}
        placeholder="Ask a question about your company…"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <button
        onClick={ask}
        disabled={loading || !tenantId || !message}
        style={{
          padding: "10px 18px",
          background: "#3ddc97",
          color: "#0b0d12",
          border: 0,
          borderRadius: 8,
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        {loading ? "Thinking…" : "Ask"}
      </button>

      {answer && (
        <section style={{ marginTop: 28 }}>
          <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
            {answer}
          </div>
          {citations.length > 0 && (
            <ul style={{ color: "#9aa0a6", fontSize: 14, marginTop: 16 }}>
              {citations.map((c, i) => (
                <li key={c.chunkId}>
                  [{i + 1}] {c.uri ?? `document ${c.documentId}`}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
