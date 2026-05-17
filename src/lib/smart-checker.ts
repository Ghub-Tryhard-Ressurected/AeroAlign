/**
 * SMART Goal Quality Checker — Rule-based, zero API cost.
 * Per AeroAlign Blueprint Part 7 Innovation 5.
 *
 * IMPORTANT: This is a soft helper — it NEVER blocks submission.
 * Run client-side for instant feedback (no server round-trip needed).
 */

export type SMARTResult = {
  score: number;          // 0–100
  warnings: string[];
  level: "green" | "yellow" | "red";
};

export function checkGoalQuality(title: string, description: string): SMARTResult {
  const warnings: string[] = [];
  let score = 100;
  const text = `${title} ${description}`.toLowerCase();

  // Check 1: Has a quantifiable number
  if (!/\d+/.test(text)) {
    warnings.push("Add a specific number — e.g. 'by 15%' or '50 units'");
    score -= 30;
  }

  // Check 2: Has a time reference
  if (!/(q1|q2|q3|q4|january|february|march|april|may|june|july|august|september|october|november|december|by|before|within|week|month|quarter|year|annual|h1|h2)/i.test(text)) {
    warnings.push("Add a time reference — e.g. 'by Q2' or 'within 90 days'");
    score -= 20;
  }

  // Check 3: Not too short (vague)
  if (title.trim().split(" ").filter(Boolean).length < 4) {
    warnings.push("Goal title is too short — be more specific about what you're achieving");
    score -= 20;
  }

  // Check 4: Has a clear action verb
  if (!/(increase|reduce|improve|achieve|deliver|complete|implement|launch|train|build|develop|maintain|ensure|grow|decrease|cut|drive|expand|optimise|optimize|resolve|establish|create|deploy)/i.test(text)) {
    warnings.push("Start with an action verb — e.g. 'Increase', 'Reduce', 'Implement'");
    score -= 15;
  }

  const finalScore = Math.max(0, score);
  const level: SMARTResult["level"] =
    finalScore >= 80 ? "green" : finalScore >= 50 ? "yellow" : "red";

  return { score: finalScore, warnings, level };
}

export const LEVEL_COLORS = {
  green:  { bg: "#22c55e20", text: "#22c55e", label: "Strong" },
  yellow: { bg: "#eab30820", text: "#eab308", label: "Needs Work" },
  red:    { bg: "#ef444420", text: "#ef4444", label: "Weak" },
};
