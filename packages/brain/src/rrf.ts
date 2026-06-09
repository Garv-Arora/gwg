/**
 * Reciprocal Rank Fusion (PRD §13) — merges the vector and keyword result
 * lists into one ranking without needing comparable scores. Pure + unit-tested.
 *
 *   score(id) = Σ over lists of 1 / (k + rank_in_list)
 */
export interface FusedResult {
  id: string;
  score: number;
}

export function reciprocalRankFusion(lists: string[][], k = 60): FusedResult[] {
  const scores = new Map<string, number>();
  for (const list of lists) {
    list.forEach((id, idx) => {
      const rank = idx + 1;
      scores.set(id, (scores.get(id) ?? 0) + 1 / (k + rank));
    });
  }
  return [...scores.entries()]
    .map(([id, score]) => ({ id, score }))
    .sort((a, b) => b.score - a.score);
}
