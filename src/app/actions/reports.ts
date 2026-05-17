"use server";

import { createClient } from "@/lib/supabase/server";

export type CompletionRow = {
  employee_id: string;
  employee_name: string;
  manager_name: string;
  department: string;
  employee_complete: boolean;
  manager_complete: boolean;
};

export async function fetchCompletionReport() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  
  const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).single();
  if (profile?.role !== "Admin") throw new Error("Forbidden");

  // Find active cycle
  const now = new Date().toISOString();
  const { data: activeCycle } = await supabase
    .from("cycles")
    .select("id, name, phase, window_open, window_close")
    .lte("window_open", now)
    .gte("window_close", now)
    .limit(1)
    .single();

  if (!activeCycle) {
    return { cycle: null, data: [] };
  }

  // Fetch employees and their managers
  const { data: users } = await supabase
    .from("users")
    .select(`
      id, full_name, department, role,
      manager:users!manager_id(full_name)
    `)
    .eq("role", "Employee");

  // Fetch goal sheets to check if employee has logged actuals
  // We look at all approved sheets
  const { data: sheets } = await supabase
    .from("goal_sheets")
    .select(`
      id, employee_id,
      goals ( actual_achievement, actual_date )
    `)
    .eq("state", "Approved");

  // Fetch checkin comments for the active cycle
  const { data: checkins } = await supabase
    .from("checkin_comments")
    .select("sheet_id")
    .eq("cycle_id", activeCycle.id);

  const checkinSheetIds = new Set((checkins || []).map(c => c.sheet_id));

  const report: CompletionRow[] = (users || []).map(user => {
    // Find sheets for this user
    const userSheets = (sheets || []).filter(s => s.employee_id === user.id);
    
    // Employee is complete if ANY goal has actual_achievement or actual_date not null
    let empComplete = false;
    for (const sheet of userSheets) {
      if ((sheet.goals || []).some((g: any) => g.actual_achievement !== null || g.actual_date !== null)) {
        empComplete = true;
        break;
      }
    }

    // Manager is complete if there is a checkin comment for ANY of this user's sheets in the active cycle
    const mgrComplete = userSheets.some(s => checkinSheetIds.has(s.id));

    return {
      employee_id: user.id,
      employee_name: user.full_name,
      department: user.department || "Unknown",
      manager_name: (user.manager as any)?.full_name || "Unassigned",
      employee_complete: empComplete,
      manager_complete: mgrComplete,
    };
  });

  return { cycle: activeCycle, data: report };
}
