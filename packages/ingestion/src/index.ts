/**
 * @adaapt/ingestion — Layer 1 connectors + the Inngest ingestion pipeline
 * (PRD §12). Built in Phase 1: connectors (Upload + Gmail first per §21),
 * extract → chunk → embed → extract-entities → resolve → layer-update → finalize.
 *
 * Phase 0 establishes the seam only. The pipeline is idempotent per
 * (sourceId, externalId) and runs every step under withTenant() from @adaapt/db
 * so RLS scopes all writes.
 */
export const INGESTION_PIPELINE = "brain/ingest.document";
export const SYNC_SOURCE = "brain/sync.source";
