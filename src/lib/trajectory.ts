/**
 * Trajectory Forecasting — Deterministic math per UoM type.
 * Per AeroAlign Blueprint Part 7 Innovation 2.
 *
 * Inputs: goal data + cycle timing (days elapsed / total days).
 * Outputs: projected value, confidence band, human-readable message.
 */

export type GoalForTrajectory = {
  uom: "Numeric" | "Percentage" | "Timeline" | "Zero";
  direction: "HigherBetter" | "LowerBetter" | null;
  target_value: number | null;
  target_date: string | null;
  actual_achievement: number | null;
  actual_date: string | null;
  created_at: string;
};

export type TrajectoryResult = {
  confidence: "green" | "yellow" | "red";
  projectedValue?: number;
  message: string;
};

function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeTrajectory(
  goal: GoalForTrajectory,
  daysElapsed: number,
  totalDays: number
): TrajectoryResult {
  const actual = goal.actual_achievement ?? 0;

  switch (goal.uom) {
    case "Numeric":
    case "Percentage": {
      const target = goal.target_value;
      if (!target || target === 0 || daysElapsed === 0) {
        return { confidence: "yellow", message: "Not enough data yet to project." };
      }

      const projected = (actual / daysElapsed) * totalDays;

      if (goal.direction === "HigherBetter") {
        const onTrack = projected >= target;
        const nearlyOnTrack = projected >= target * 0.8;
        return {
          projectedValue: projected,
          confidence: onTrack ? "green" : nearlyOnTrack ? "yellow" : "red",
          message: `On pace for ${projected.toFixed(1)} vs target ${target}`,
        };
      } else {
        // LowerBetter — e.g. TAT, Cost, Defect Rate
        const onTrack = projected <= target;
        return {
          projectedValue: projected,
          confidence: onTrack ? "green" : "red",
          message: `Trending toward ${projected.toFixed(1)}, target ≤ ${target}`,
        };
      }
    }

    case "Timeline": {
      const now = new Date();
      const deadline = goal.target_date ? new Date(goal.target_date) : null;
      if (!deadline) return { confidence: "yellow", message: "No deadline set." };

      const daysLeft = daysBetween(now, deadline);
      if (goal.actual_date) {
        const completedOn = new Date(goal.actual_date);
        return completedOn <= deadline
          ? { confidence: "green", message: `Completed on time (${goal.actual_date}).` }
          : { confidence: "red",   message: `Completed ${daysBetween(deadline, completedOn)} days late.` };
      }

      return {
        confidence: daysLeft > 14 ? "green" : daysLeft > 0 ? "yellow" : "red",
        message: daysLeft > 0
          ? `${daysLeft} days remaining before deadline`
          : `${Math.abs(daysLeft)} days past deadline — not yet marked complete`,
      };
    }

    case "Zero": {
      return {
        projectedValue: actual,
        confidence: actual === 0 ? "green" : "red",
        message: actual === 0
          ? "No incidents recorded — on track."
          : `${actual} incident(s) recorded — target missed.`,
      };
    }

    default:
      return { confidence: "yellow", message: "Cannot compute trajectory." };
  }
}

export const TRAJ_COLORS = {
  green:  { bg: "#22c55e20", text: "#22c55e", icon: "↗", label: "On Track" },
  yellow: { bg: "#eab30820", text: "#eab308", icon: "→", label: "At Risk" },
  red:    { bg: "#ef444420", text: "#ef4444", icon: "↘", label: "Behind"   },
};
