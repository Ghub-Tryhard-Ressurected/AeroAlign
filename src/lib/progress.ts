/**
 * Progress score computation — AeroAlign Business Rules (BUSINESS_RULES.md)
 * Called server-side only. Never import this in client components.
 *
 * Scores are expressed as percentages (0–150). Capped at 150% per blueprint.
 */

export type GoalForScore = {
  uom: "Numeric" | "Percentage" | "Timeline" | "Zero";
  direction: "HigherBetter" | "LowerBetter" | null;
  target_value: number | null;
  target_date: string | null;         // ISO date string
  actual_achievement: number | null;
  actual_date: string | null;         // ISO date string
  created_at: string;                 // for timeline baseline
};

const CAP = 150;

export function computeProgressScore(goal: GoalForScore): number {
  const actual = goal.actual_achievement ?? 0;

  switch (goal.uom) {
    case "Numeric":
    case "Percentage": {
      const target = goal.target_value;
      if (!target || target === 0) return 0;

      if (goal.direction === "HigherBetter") {
        // More is better — e.g. Sales Revenue, Customer Satisfaction
        return Math.min((actual / target) * 100, CAP);
      } else {
        // LowerBetter — e.g. Turnaround Time, Cost, Defects
        if (actual === 0) return CAP;   // nothing used yet = perfect
        return Math.min((target / actual) * 100, CAP);
      }
    }

    case "Timeline": {
      // Score based on whether milestone was completed by deadline
      const deadline  = goal.target_date ? new Date(goal.target_date).getTime() : null;
      const completed = goal.actual_date  ? new Date(goal.actual_date).getTime()  : null;
      if (!deadline) return 0;
      if (!completed) return 0;     // not yet marked done

      if (completed <= deadline) return 100; // on time or early

      // Late: penalise proportionally relative to the full window
      const start     = new Date(goal.created_at).getTime();
      const totalMs   = deadline - start;
      const lateMs    = completed - deadline;
      if (totalMs <= 0) return 0;
      return Math.max(0, 100 - (lateMs / totalMs) * 100);
    }

    case "Zero": {
      // Zero incidents = 100 %, anything else = 0 %
      return actual === 0 ? 100 : 0;
    }

    default:
      return 0;
  }
}

/** Returns a colour token and label for a score value */
export function scoreToLabel(score: number): { color: string; label: string } {
  if (score >= 100) return { color: "#22c55e", label: "On Track" };
  if (score >= 70)  return { color: "#eab308", label: "At Risk" };
  return               { color: "#ef4444", label: "Behind" };
}
