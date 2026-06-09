/**
 * Grounded chat (PRD §10 M5, §13). Retrieve → synthesize an answer from the
 * retrieved context only → cite sources → persist the conversation. "Grounded
 * or silent" (§5): when the brain lacks the answer, it says so rather than
 * inventing one.
 */
import { withTenant } from "@adaapt/db";
import type { Citation, SearchPassage, TenantContext } from "@adaapt/shared";
import { writeAudit } from "@adaapt/shared";
import { anthropic, cachedSystem, MODELS } from "@adaapt/llm";
import {
  retrieve,
  toCitations,
  type RetrievalDeps,
  type EntityHit,
} from "./retrieval.js";

export interface LlmMessage {
  role: "user" | "assistant";
  content: string;
}

export interface Llm {
  complete(opts: { system: string; messages: LlmMessage[] }): Promise<string>;
}

export interface ChatDeps extends RetrievalDeps {
  llm: Llm;
}

export interface GroundedAnswer {
  answer: string;
  citations: Citation[];
  conversationId: string;
}

const REFUSAL =
  "I don't have enough information in the brain to answer that. Try connecting a relevant source, or rephrasing.";

const GROUNDING_SYSTEM = `You are the company's brain. Answer ONLY from the\
 provided context passages. If the context does not contain the answer, say you\
 don't know — never invent facts. Cite every factual claim with the bracketed\
 number of the passage it came from, e.g. [1] or [2]. Be concise.`;

/** Claude Sonnet 4.6 grounded synthesizer (production). */
export class ClaudeLlm implements Llm {
  async complete(opts: {
    system: string;
    messages: LlmMessage[];
  }): Promise<string> {
    const res = await anthropic().messages.create({
      model: MODELS.CHAT,
      max_tokens: 2000,
      system: cachedSystem(opts.system),
      messages: opts.messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    });
    const block = res.content.find((b) => b.type === "text");
    return block && block.type === "text" ? block.text : "";
  }
}

function buildContext(
  passages: SearchPassage[],
  entities: EntityHit[],
): string {
  const lines = passages.map(
    (p, i) => `[${i + 1}] (doc ${p.documentId}) ${p.text}`,
  );
  if (entities.length > 0) {
    lines.push("\nKnown entities:");
    for (const e of entities) {
      const rels = e.relationships
        .map((r) => `${r.predicate} ${r.otherName}`)
        .join("; ");
      lines.push(`- ${e.name} (${e.type})${rels ? ` — ${rels}` : ""}`);
    }
  }
  return lines.join("\n");
}

/** Citations are the passages actually referenced by [n] markers (fallback: top passage). */
function citedPassages(answer: string, passages: SearchPassage[]): Citation[] {
  const referenced = new Set<number>();
  for (const m of answer.matchAll(/\[(\d+)\]/g)) {
    const n = Number(m[1]);
    if (n >= 1 && n <= passages.length) referenced.add(n - 1);
  }
  const chosen =
    referenced.size > 0
      ? [...referenced].map((i) => passages[i]!)
      : passages.slice(0, 1);
  return toCitations(chosen);
}

export async function groundedAnswer(
  deps: ChatDeps,
  ctx: TenantContext,
  input: { message: string; conversationId?: string },
): Promise<GroundedAnswer> {
  const { passages, entities } = await retrieve(deps, ctx, {
    query: input.message,
  });

  let answer = REFUSAL;
  let citations: Citation[] = [];
  if (passages.length > 0) {
    answer = await deps.llm.complete({
      system: GROUNDING_SYSTEM,
      messages: [
        {
          role: "user",
          content: `Context:\n${buildContext(passages, entities)}\n\nQuestion: ${input.message}`,
        },
      ],
    });
    citations = citedPassages(answer, passages);
  }

  const conversationId = await withTenant(
    ctx.tenantId,
    async (tx) => {
      const convo = input.conversationId
        ? await tx.conversation.findUniqueOrThrow({
            where: { id: input.conversationId },
          })
        : await tx.conversation.create({
            data: {
              tenantId: ctx.tenantId,
              channel: ctx.scopes === null ? "web" : "mcp",
              userId: ctx.actor.startsWith("user:") ? ctx.actor.slice(5) : null,
            },
          });
      await tx.message.create({
        data: {
          conversationId: convo.id,
          role: "user",
          content: input.message,
        },
      });
      await tx.message.create({
        data: {
          conversationId: convo.id,
          role: "assistant",
          content: answer,
          citations: citations as unknown as object,
        },
      });
      await writeAudit(tx, ctx, {
        action: "brain.query",
        target: convo.id,
        metadata: { passages: passages.length, citations: citations.length },
      });
      return convo.id;
    },
    deps.prisma,
  );

  return { answer, citations, conversationId };
}
