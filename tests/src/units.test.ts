import { describe, expect, test } from "vitest";
import { reciprocalRankFusion } from "@adaapt/brain";
import { chunkText } from "@adaapt/ingestion";

describe("reciprocal rank fusion (PRD §13)", () => {
  test("rewards documents ranked highly across lists", () => {
    const fused = reciprocalRankFusion([
      ["a", "b", "c"],
      ["b", "a", "d"],
    ]);
    // 'a' and 'b' appear in both lists near the top → outrank single-list ids.
    expect(fused[0]!.id === "a" || fused[0]!.id === "b").toBe(true);
    const ids = fused.map((f) => f.id);
    expect(ids.indexOf("a")).toBeLessThan(ids.indexOf("c"));
    expect(ids.indexOf("b")).toBeLessThan(ids.indexOf("d"));
  });

  test("scores descend", () => {
    const fused = reciprocalRankFusion([["x", "y", "z"]]);
    expect(fused[0]!.score).toBeGreaterThanOrEqual(fused[1]!.score);
  });
});

describe("chunker (PRD §12)", () => {
  test("returns a single chunk for short text", () => {
    expect(chunkText("hello world")).toEqual(["hello world"]);
  });

  test("splits long text into multiple overlapping chunks", () => {
    const para = Array.from(
      { length: 40 },
      (_, i) => `Sentence number ${i}.`,
    ).join(" ");
    const big = `${para}\n\n${para}\n\n${para}`;
    const chunks = chunkText(big, { maxChars: 200, overlapChars: 40 });
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.length <= 300)).toBe(true);
  });

  test("empty input yields no chunks", () => {
    expect(chunkText("   ")).toEqual([]);
  });
});
