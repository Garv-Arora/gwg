import { z } from "zod";

/** Three-tier packaging (PRD §19). Limits are enforced server-side (§10 M9). */
export const PlanSchema = z.enum(["SOLO", "OPERATOR", "SCALE"]);
export type Plan = z.infer<typeof PlanSchema>;

export interface PlanLimits {
  seats: number; // -1 = custom/unlimited
  sources: number; // -1 = all connectors
  mcpTokens: number; // -1 = unlimited
  /** Scheduled re-sync cadence in hours (PRD §12, §19). */
  syncIntervalHours: number;
}

/**
 * Exact price points and query caps are `[DECISION NEEDED]` (PRD §19/§21) — set
 * after unit-cost modeling. The structural limits below are not blocked on that.
 */
export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  SOLO: { seats: 1, sources: 2, mcpTokens: 1, syncIntervalHours: 24 },
  OPERATOR: { seats: 5, sources: -1, mcpTokens: 5, syncIntervalHours: 6 },
  SCALE: { seats: -1, sources: -1, mcpTokens: -1, syncIntervalHours: 1 },
};

const unlimited = (n: number) => n < 0;

/** True when adding one more of `resource` would stay within the plan limit. */
export function withinLimit(
  plan: Plan,
  resource: keyof Omit<PlanLimits, "syncIntervalHours">,
  currentCount: number,
): boolean {
  const limit = PLAN_LIMITS[plan][resource];
  return unlimited(limit) || currentCount < limit;
}
