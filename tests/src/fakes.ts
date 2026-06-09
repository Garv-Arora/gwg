import type { Llm, LlmMessage } from "@adaapt/brain";

/**
 * Deterministic grounded LLM for tests. Returns an answer that cites passage
 * [1], echoing a snippet of the provided context so assertions can verify the
 * answer is grounded. (The refuse-when-unknown path never reaches the LLM —
 * groundedAnswer short-circuits when there are no passages.)
 */
export class FakeLlm implements Llm {
  async complete(opts: {
    system: string;
    messages: LlmMessage[];
  }): Promise<string> {
    const user = opts.messages.find((m) => m.role === "user")?.content ?? "";
    const firstPassage = user.match(/\[1\] \(doc [^)]+\) ([^\n]+)/)?.[1] ?? "";
    return `Based on the brain: ${firstPassage.slice(0, 80)} [1]`;
  }
}
