# ADR 0001 — Vector store backend & quantization (TurboQuant deferred)

**Status:** Accepted · **Date:** 2026-06 · **Scope:** MVP

## Context

The brain stores one embedding per chunk (Voyage `voyage-3-large`, 1024-dim) and
serves them through hybrid retrieval (PRD §13). Two related decisions:

1. **Where do vectors live?** It must not weaken the DB-level tenant-isolation
   moat (PRD §14), which is the core enterprise selling point.
2. **Do we compress vectors** (quantization) for the MVP?

## Decision

**Vector store: Turbopuffer in production, pgvector for local/CI** — both behind
one `VectorStore` interface (`packages/brain/src/vector-store.ts`).

- Turbopuffer uses **one namespace per tenant** (`t_{tenantId}`), so a query can
  only ever touch a single tenant's vectors.
- Authoritative content + access control stay in the **RLS-isolated Postgres**;
  the store holds only `id + vector`. Passages are always hydrated from Postgres
  by id under `withTenant()`. Moving embeddings out of the DB therefore does not
  weaken isolation.
- pgvector (vectors in the `Chunk.embedding` column, searched under RLS) is the
  local/CI implementation, so the whole pipeline runs with no external service.

**Quantization: full-precision vectors for the MVP. TurboQuant deferred.**

[TurboQuant](https://en.wikipedia.org/wiki/TurboQuant) is Google Research's
online, data-oblivious vector-quantization algorithm (Zandieh, Daliri, Hadian,
Mirrokni; ICLR 2026) — it compresses high-dimensional vectors ~6× with near-zero
accuracy loss and no retraining, by applying a random orthogonal rotation that
spreads each vector's energy evenly across coordinates before low-bit
quantization.

TurboQuant is a **compression technique that runs inside a vector store, not a
store itself** — it is complementary to Turbopuffer, not an alternative. It is a
**scale/cost optimization** (memory footprint at millions of vectors), not a
correctness or product feature. At the MVP scale target (~100k docs/tenant; PRD
§15) full-precision vectors are sufficient, and TurboQuant is research-stage
(ICLR 2026) with implementation availability still to be confirmed.

## Consequences

- The MVP ships full-precision vectors; no quantization risk on the critical
  path.
- The `VectorStore` interface is the seam: a quantizer (TurboQuant or another
  product-quantization scheme) can be added **inside** a store implementation
  later — transforming vectors on `upsert`/`query` — **without touching** the
  ingestion pipeline, retrieval, or chat.
- **Revisit when:** per-tenant vector memory/cost becomes material at scale, or a
  vetted TurboQuant implementation is available. Benchmark recall@k and latency
  before/after on a real tenant corpus before enabling it.

## Sources

- [TurboQuant — Wikipedia](https://en.wikipedia.org/wiki/TurboQuant)
- [Google publishes TurboQuant to ease AI memory strain — TechInformed](https://techinformed.com/google-publishes-turboquant-to-ease-ai-memory-strain/)
- [TurboQuant: KV Cache Compression — DEV Community](https://dev.to/arshtechpro/turboquant-what-developers-need-to-know-about-googles-kv-cache-compression-eeg)
