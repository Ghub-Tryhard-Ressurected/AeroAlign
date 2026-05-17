"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

// ── List parent KPIs (goals on admin/manager's own sheet) ─────────────────────

export async function listParentKPIs() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Fetch all goals from the current user's sheets (admin's goals = parent KPIs)
  const { data } = await supabase
    .from("goals")
    .select(`
      id, thrust_area, title, uom, direction, target_value, target_date,
      actual_achievement, actual_date, weightage, status, created_at,
      sheet:goal_sheets!inner(cycle_id, cycle:cycles(name))
    `)
    .eq("goal_sheets.employee_id", user.id)
    .eq("is_shared_kpi", false)
    .order("created_at", { ascending: false });

  // For each, count linked copies
  const kpis = data ?? [];
  const withCounts = await Promise.all(
    kpis.map(async (kpi: any) => {
      const { count } = await supabase
        .from("goals")
        .select("*", { count: "exact", head: true })
        .eq("parent_kpi_id", kpi.id);
      return { ...kpi, linked_count: count ?? 0 };
    })
  );

  return withCounts;
}

// ── List all employees (for KPI push selection) ───────────────────────────────

export async function listAllEmployees() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("users")
    .select("id, full_name, email, department")
    .eq("role", "Employee")
    .order("full_name");
  return data ?? [];
}

// ── Create shared KPI + push copies to selected employees ────────────────────

export async function createSharedKPI(
  _prev: string | null,
  formData: FormData
): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "Not authenticated";

  const { data: roleText } = await supabase.rpc("get_my_role");
  if (!["Admin", "Manager"].includes(roleText ?? "")) {
    return "Only Admin or Manager can create shared KPIs";
  }

  // Active cycle (goal-setting or any open cycle)
  const now = new Date().toISOString();
  const { data: cycle } = await supabase
    .from("cycles")
    .select("id")
    .lte("window_open", now)
    .gte("window_close", now)
    .order("window_open", { ascending: false })
    .limit(1)
    .single();

  if (!cycle) return "No active cycle open. Admin must open a goal-setting window first.";

  // Get or create creator's goal sheet for this cycle
  const { data: existingSheet } = await supabase
    .from("goal_sheets")
    .select("id")
    .eq("employee_id", user.id)
    .eq("cycle_id", cycle.id)
    .single();

  let sheetId: string;
  if (existingSheet) {
    sheetId = existingSheet.id;
  } else {
    const { data: newSheet, error } = await supabase
      .from("goal_sheets")
      .insert({ employee_id: user.id, cycle_id: cycle.id, state: "Approved", is_locked: false })
      .select("id")
      .single();
    if (error) return error.message;
    sheetId = newSheet.id;
  }

  // Build parent KPI payload
  const uom = formData.get("uom") as string;
  const basePayload: Record<string, unknown> = {
    thrust_area: formData.get("thrust_area"),
    title: formData.get("title"),
    description: formData.get("description") || null,
    uom,
    weightage: 10,          // admin sheet — weightage irrelevant
    status: "Not Started",
    is_shared_kpi: false,   // parent is the root, not a shared copy
  };

  if (uom === "Numeric" || uom === "Percentage") {
    basePayload.direction    = formData.get("direction");
    basePayload.target_value = parseFloat(formData.get("target_value") as string);
  } else if (uom === "Timeline") {
    basePayload.target_date  = formData.get("target_date");
  } else if (uom === "Zero") {
    basePayload.target_value = 0;
  }

  // Insert parent KPI goal
  const { data: parentGoal, error: parentErr } = await supabase
    .from("goals")
    .insert({ ...basePayload, sheet_id: sheetId })
    .select("id")
    .single();
  if (parentErr) return parentErr.message;

  // Push copies to selected employees
  const employeeIds = formData.getAll("employee_ids") as string[];
  if (employeeIds.length === 0) return "Select at least one recipient employee";

  let pushed = 0;
  for (const empId of employeeIds) {
    // Must have an approved sheet in ANY cycle (goal-setting cycle)
    const { data: empSheet } = await supabase
      .from("goal_sheets")
      .select("id")
      .eq("employee_id", empId)
      .eq("state", "Approved")
      .limit(1)
      .single();

    if (!empSheet) continue;

    const { count } = await supabase
      .from("goals")
      .select("*", { count: "exact", head: true })
      .eq("sheet_id", empSheet.id);
    if ((count ?? 0) >= 8) continue;

    await supabase.from("goals").insert({
      ...basePayload,
      sheet_id:      empSheet.id,
      is_shared_kpi: true,
      parent_kpi_id: parentGoal.id,
      weightage:     10,   // default — employee adjusts
    });
    pushed++;
  }

  if (pushed === 0) {
    // Clean up orphan parent goal
    await supabase.from("goals").delete().eq("id", parentGoal.id);
    return "No eligible employees found. Employees must have an Approved goal sheet with fewer than 8 goals.";
  }

  revalidatePath("/admin/kpis");
  return null;
}

// ── Sync KPI achievement: update parent + all linked copies ───────────────────

export async function syncKPIAchievement(
  parentGoalId: string,
  actual: number,
  actualDate: string | null
): Promise<string | null> {
  const supabase = await createClient();

  const update: Record<string, unknown> = { actual_achievement: actual };
  if (actualDate) update.actual_date = actualDate;

  // Update parent
  const { error: pErr } = await supabase
    .from("goals")
    .update(update)
    .eq("id", parentGoalId);
  if (pErr) return pErr.message;

  // Cascade to all linked children
  const { error: cErr } = await supabase
    .from("goals")
    .update(update)
    .eq("parent_kpi_id", parentGoalId);
  if (cErr) return cErr.message;

  revalidatePath("/admin/kpis");
  revalidatePath("/employee/achievements");
  revalidatePath("/manager/checkins");
  return null;
}

// ── Update weightage on a shared KPI copy (recipient employee) ────────────────

export async function updateSharedKPIWeightage(
  goalId: string,
  weightage: number
): Promise<string | null> {
  const supabase = await createClient();
  if (weightage < 10) return "Minimum weightage is 10%";
  if (weightage > 100) return "Weightage cannot exceed 100%";

  const { error } = await supabase
    .from("goals")
    .update({ weightage })
    .eq("id", goalId)
    .eq("is_shared_kpi", true);   // only shared copies are editable this way

  if (error) return error.message;
  revalidatePath("/employee/goals");
  return null;
}
