"use server";

import { createClient } from "@/lib/supabase/server";

export type GraphGoalNode = {
  id: string;
  title: string;
  thrust_area: string;
  description: string | null;
  uom: "Numeric" | "Percentage" | "Timeline" | "Zero";
  direction: "HigherBetter" | "LowerBetter" | null;
  target_value: number | null;
  target_date: string | null;
  actual_achievement: number | null;
  actual_date: string | null;
  weightage: number;
  status: string;
  is_shared_kpi: boolean;
  parent_kpi_id: string | null;
  created_at: string;
  owner_name: string;
};

export async function fetchGraphData() {
  const supabase = await createClient();

  const now = new Date().toISOString();
  const { data: activeCycle } = await supabase
    .from("cycles")
    .select("id, name, phase, window_open, window_close")
    .lte("window_open", now)
    .gte("window_close", now)
    .limit(1)
    .single();

  if (!activeCycle) return { cycle: null, goals: [] };

  // Fetch all sheets for the active cycle, joined with user full_name
  const { data: sheets } = await supabase
    .from("goal_sheets")
    .select(`
      id,
      users (full_name),
      goals (
        id, title, thrust_area, description, uom, direction, target_value, target_date,
        actual_achievement, actual_date, weightage, status, is_shared_kpi, parent_kpi_id, created_at
      )
    `)
    .eq("state", "Approved");

  const flatGoals: GraphGoalNode[] = (sheets ?? []).flatMap((s: any) => {
    // PostgREST returns singular object for one-to-one or many-to-one, 
    // but the alias might be 'users' if we don't specify it.
    const ownerName = s.users?.full_name || "Unknown";
    return (s.goals ?? []).map((g: any) => ({
      ...g,
      owner_name: ownerName,
    }));
  });

  return { cycle: activeCycle, goals: flatGoals };
}
