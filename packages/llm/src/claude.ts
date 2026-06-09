import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | undefined;

/** Lazily-constructed Anthropic client (reads ANTHROPIC_API_KEY from env). */
export function anthropic(): Anthropic {
  if (!client) client = new Anthropic();
  return client;
}

/**
 * Build a cache-breakpointed system prompt (PRD §7.1 cost controls: prompt
 * caching on the system prompt + stable brain context). Stable content goes
 * first with a cache_control breakpoint; volatile per-request content must be
 * appended to `messages`, never interpolated here (see shared/prompt-caching).
 */
export function cachedSystem(text: string): Anthropic.TextBlockParam[] {
  return [{ type: "text", text, cache_control: { type: "ephemeral" } }];
}
