import { createHash } from "node:crypto";

/**
 * Text extraction (PRD §12 step 1). V1 MVP supports the text-native types
 * (TXT/MD/CSV) and raw pasted text; PDF/DOCX parsing slots in here behind the
 * same interface in a follow-up. Returns the text plus a content hash used for
 * change detection / idempotent re-ingest.
 */
export interface ExtractedDocument {
  text: string;
  contentHash: string;
}

const TEXT_MIME = new Set([
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
]);

export function extractText(
  content: string | Buffer,
  mimeType?: string,
): ExtractedDocument {
  if (mimeType && !TEXT_MIME.has(mimeType) && !mimeType.startsWith("text/")) {
    throw new Error(`Unsupported MIME type for V1 extraction: ${mimeType}`);
  }
  const text = (
    typeof content === "string" ? content : content.toString("utf8")
  ).trim();
  const contentHash = createHash("sha256").update(text).digest("hex");
  return { text, contentHash };
}
