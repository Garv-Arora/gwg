/**
 * Dependency wiring. Production reads backends from env; tests construct the
 * deps with deterministic fakes so the whole pipeline + retrieval + chat run
 * without API keys or external services.
 */
import { prisma as defaultPrisma, type PrismaClient } from "@adaapt/db";
import { embedderFromEnv } from "./embeddings.js";
import { vectorStoreFromEnv } from "./vector-store.js";
import { VoyageReranker } from "./reranker.js";
import { ClaudeLlm, type ChatDeps } from "./chat.js";

/** Production chat/retrieval deps from environment configuration. */
export function makeChatDeps(prisma: PrismaClient = defaultPrisma): ChatDeps {
  return {
    prisma,
    embedder: embedderFromEnv(),
    vectorStore: vectorStoreFromEnv(prisma),
    reranker: process.env.VOYAGE_API_KEY ? new VoyageReranker() : undefined,
    llm: new ClaudeLlm(),
  };
}
