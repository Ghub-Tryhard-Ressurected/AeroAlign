"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

// ── Types ─────────────────────────────────────────────────────────────────────

export type GoalRow = {
  id: string;
  thrust_area: string;
  title: string;
  description: string | null;
  uom: "Numeric" | "Percentage" | "Timeline" | "Zero";
  direction: "HigherBetter" | "LowerBetter" | null;
  target_value: number | null;
  target_date: string | null;
  weightage: number;
  status: "Not Started" | "On Track" | "Completed";
  actual_achievement: number | null;
  actual_date: string | null;
  created_at: string;
  is_shared_kpi: boolean;
  parent_kpi_id: string | null;
};

export type SheetRow = {
  id: string;
  state: "Draft" | "Pending Approval" | "Approved" | "Returned for Rework";
  is_locked: boolean;
  rework_note: string | null;
  submitted_at: string | null;
};

// ── Queries ───────────────────────────────────────────────────────────────────

export async function getActiveCycle() {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { data } = await supabase
    .from("cycles")
    .select("id, name, phase")
    .lte("window_open", now)
    .gte("window_close", now)
    .order("window_open", { ascending: false })
    .limit(1)
    .single();
  return data;
}

export async function getOrCreateSheet(cycleId: string): Promise<SheetRow> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: existing } = await supabase
    .from("goal_sheets")
    .select("id, state, is_locked, rework_note, submitted_at")
    .eq("employee_id", user.id)
    .eq("cycle_id", cycleId)
    .single();

  if (existing) return existing as SheetRow;

  const { data: created, error } = await supabase
    .from("goal_sheets")
    .insert({ employee_id: user.id, cycle_id: cycleId })
    .select("id, state, is_locked, rework_note, submitted_at")
    .single();

  if (error) throw new Error(error.message);
  return created as SheetRow;
}

export async function getGoals(sheetId: string): Promise<GoalRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("goals")
    .select("id, thrust_area, title, description, uom, direction, target_value, target_date, weightage, status, actual_achievement, actual_date, created_at, is_shared_kpi, parent_kpi_id")
    .eq("sheet_id", sheetId)
    .order("created_at");
  return (data ?? []) as GoalRow[];
}

// ── Window enforcement ────────────────────────────────────────────────────────
// Returns an error string if the active cycle's phase doesn't match the needed phase.
// Admin users always bypass this check.
async function assertWindowOpen(
  supabase: Awaited<ReturnType<typeof createClient>>,
  neededPhase: "goal-setting" | "check-in"
): Promise<string | null> {
  // Admin bypass
  const { data: roleText } = await supabase.rpc("get_my_role");
  if (roleText === "Admin") return null;

  const now = new Date().toISOString();
  const { data: cycle } = await supabase
    .from("cycles")
    .select("name, phase, window_close")
    .lte("window_open", now)
    .gte("window_close", now)
    .limit(1)
    .single();

  if (!cycle) {
    return "No active window is currently open. Please wait for the Admin to open a cycle.";
  }

  const isGoalSetting = cycle.phase === "Goal Setting";
  const isCheckin     = ["Q1", "Q2", "Q3", "Q4"].includes(cycle.phase);

  if (neededPhase === "goal-setting" && !isGoalSetting) {
    return `The goal-setting window is closed. The active window is '${cycle.name}' (${cycle.phase}).`;
  }
  if (neededPhase === "check-in" && !isCheckin) {
    return `Achievement entry is only open during quarterly check-in windows. Current phase: '${cycle.phase}'.`;
  }

  return null;
}

// ── Employee Actions ──────────────────────────────────────────────────────────

export async function addGoal(
  _prev: string | null,
  formData: FormData
): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "Not authenticated";

  const sheetId = formData.get("sheet_id") as string;

  const { data: sheet } = await supabase
    .from("goal_sheets")
    .select("state, is_locked")
    .eq("id", sheetId)
    .eq("employee_id", user.id)
    .single();

  if (!sheet) return "Sheet not found";
  if (sheet.is_locked) return "Sheet is locked";
  if (!["Draft", "Returned for Rework"].includes(sheet.state))
    return "Sheet cannot be edited in its current state";

  const { count } = await supabase
    .from("goals")
    .select("*", { count: "exact", head: true })
    .eq("sheet_id", sheetId);
  if ((count ?? 0) >= 8) return "Maximum 8 goals per sheet";

  const uom = formData.get("uom") as string;
  const weightage = parseInt(formData.get("weightage") as string, 10);
  if (isNaN(weightage) || weightage < 10) return "Minimum weightage per goal is 10%";
  if (weightage > 100) return "Weightage cannot exceed 100%";

  const payload: Record<string, unknown> = {
    sheet_id: sheetId,
    thrust_area: formData.get("thrust_area"),
    title: formData.get("title"),
    description: formData.get("description") || null,
    uom,
    weightage,
    status: "Not Started",
  };

  if (uom === "Numeric" || uom === "Percentage") {
    payload.direction = formData.get("direction");
    payload.target_value = parseFloat(formData.get("target_value") as string);
  } else if (uom === "Timeline") {
    payload.target_date = formData.get("target_date");
  } else if (uom === "Zero") {
    payload.target_value = 0;
  }

  const { error } = await supabase.from("goals").insert(payload);
  if (error) return error.message;

  revalidatePath("/employee/goals");
  return null;
}

export async function deleteGoal(goalId: string): Promise<string | null> {
  const supabase = await createClient();
  const { error } = await supabase.from("goals").delete().eq("id", goalId);
  if (error) return error.message;
  revalidatePath("/employee/goals");
  return null;
}

export async function submitSheet(sheetId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "Not authenticated";

  const { data: goals } = await supabase
    .from("goals")
    .select("weightage")
    .eq("sheet_id", sheetId);

  if (!goals || goals.length === 0) return "Add at least one goal before submitting";

  const total = goals.reduce((s, g) => s + g.weightage, 0);
  if (total !== 100) return `Total weightage must equal 100%. Currently: ${total}%`;

  const { error } = await supabase
    .from("goal_sheets")
    .update({ state: "Pending Approval", submitted_at: new Date().toISOString() })
    .eq("id", sheetId)
    .eq("employee_id", user.id);

  if (error) return error.message;
  revalidatePath("/employee/goals");
  return null;
}

// ── Manager Actions ───────────────────────────────────────────────────────────

export async function approveSheet(sheetId: string): Promise<string | null> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("goal_sheets")
    .update({ state: "Approved", is_locked: true, reviewed_at: new Date().toISOString() })
    .eq("id", sheetId);
  if (error) return error.message;
  revalidatePath("/manager/review");
  return null;
}

export async function returnSheet(sheetId: string, note: string): Promise<string | null> {
  const supabase = await createClient();
  if (!note.trim()) return "Rework note is required";
  const { error } = await supabase
    .from("goal_sheets")
    .update({ state: "Returned for Rework", rework_note: note, reviewed_at: new Date().toISOString() })
    .eq("id", sheetId);
  if (error) return error.message;
  revalidatePath("/manager/review");
  return null;
}

// ── M2: Achievement update (employee) ────────────────────────────────────────

export async function updateAchievement(
  goalId: string,
  actual: number,
  actualDate: string | null,
  status: "Not Started" | "On Track" | "Completed"
): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "Not authenticated";

  // Window enforcement (admin bypass built-in)
  const windowErr = await assertWindowOpen(supabase, "check-in");
  if (windowErr) return windowErr;

  // Shared KPI copies: actual is controlled by admin sync only
  const { data: goal } = await supabase
    .from("goals").select("is_shared_kpi").eq("id", goalId).single();
  if (goal?.is_shared_kpi) return "This is a shared KPI — actual is synced by Admin. You can only update its status.";

  const payload: Record<string, unknown> = {
    actual_achievement: actual,
    status,
  };
  if (actualDate) payload.actual_date = actualDate;

  const { error } = await supabase
    .from("goals")
    .update(payload)
    .eq("id", goalId);

  if (error) return error.message;
  revalidatePath("/employee/achievements");
  revalidatePath("/manager/checkins");
  return null;
}

// ── M2: Check-in comment (manager) ───────────────────────────────────────────

export async function addCheckinComment(
  sheetId: string,
  cycleId: string,
  comment: string
): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "Not authenticated";
  if (!comment.trim()) return "Comment cannot be empty";

  // Window enforcement — managers submit check-in comments during Q1-Q4
  const windowErr = await assertWindowOpen(supabase, "check-in");
  if (windowErr) return windowErr;

  const { error } = await supabase.from("checkin_comments").insert({
    sheet_id:   sheetId,
    cycle_id:   cycleId,
    manager_id: user.id,
    comment:    comment.trim(),
  });

  if (error) return error.message;
  revalidatePath("/manager/checkins");
  return null;
}
