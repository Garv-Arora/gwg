import { prisma as defaultPrisma, type PrismaClient } from "@adaapt/db";
import {
  embedderFromEnv,
  vectorStoreFromEnv,
  entityExtractorFromEnv,
} from "@adaapt/brain";
import type { IngestDeps } from "./pipeline.js";

/** Production ingestion deps from environment configuration. */
export function makeIngestDeps(
  prisma: PrismaClient = defaultPrisma,
): IngestDeps {
  return {
    prisma,
    embedder: embedderFromEnv(),
    vectorStore: vectorStoreFromEnv(prisma),
    extractor: entityExtractorFromEnv(),
  };
}
