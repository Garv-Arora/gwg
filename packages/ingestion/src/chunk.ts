/**
 * Recursive/semantic chunking (PRD §12 step 2): ~512–800 tokens with ~80-token
 * overlap. We approximate tokens at ~4 chars/token, split on paragraph then
 * sentence boundaries, and pack greedily so chunks stay coherent. Pure + tested.
 */
export interface ChunkOptions {
  maxChars?: number; // ~600 tokens
  overlapChars?: number; // ~80 tokens
}

export function chunkText(text: string, opts: ChunkOptions = {}): string[] {
  const maxChars = opts.maxChars ?? 2400;
  const overlapChars = opts.overlapChars ?? 320;
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (!clean) return [];

  // Split into atomic units (paragraphs, then over-long paragraphs by sentence).
  const units: string[] = [];
  for (const para of clean.split(/\n{2,}/)) {
    const p = para.trim();
    if (!p) continue;
    if (p.length <= maxChars) {
      units.push(p);
    } else {
      let buf = "";
      for (const sentence of p.split(/(?<=[.!?])\s+/)) {
        if (buf.length + sentence.length + 1 > maxChars && buf) {
          units.push(buf.trim());
          buf = "";
        }
        buf += (buf ? " " : "") + sentence;
      }
      if (buf.trim()) units.push(buf.trim());
    }
  }

  // Pack units into chunks, carrying a character overlap between them.
  const chunks: string[] = [];
  let current = "";
  for (const unit of units) {
    if (current.length + unit.length + 2 > maxChars && current) {
      chunks.push(current.trim());
      current = overlapChars > 0 ? current.slice(-overlapChars) : "";
    }
    current += (current ? "\n\n" : "") + unit;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

/** Rough token estimate (~4 chars/token) for storing `tokenCount`. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}
