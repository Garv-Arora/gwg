/**
 * @adaapt/ingestion — Layer 1 connectors + the ingestion pipeline (PRD §12).
 * V1 MVP ships the Upload (text) path synchronously; the same pipeline is what
 * the Inngest `brain/ingest.document` workflow and the Gmail/Drive connectors
 * fan out into in later phases.
 */
export const INGESTION_PIPELINE = "brain/ingest.document";
export const SYNC_SOURCE = "brain/sync.source";

export * from "./extract.js";
export * from "./chunk.js";
export * from "./pipeline.js";
export * from "./deps.js";
