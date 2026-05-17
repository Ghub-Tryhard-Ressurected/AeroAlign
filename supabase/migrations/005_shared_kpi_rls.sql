-- =============================================================
-- AeroAlign · Migration 005 · Shared KPI RLS
-- Run in Supabase SQL Editor
-- =============================================================

-- Admin/Manager can INSERT goals on any sheet (for pushing KPIs)
CREATE POLICY "admin_insert_goals" ON goals FOR INSERT
  WITH CHECK (public.get_my_role() IN ('Admin', 'Manager'));

-- Admin/Manager can UPDATE any goal (for syncing KPI achievements)
CREATE POLICY "admin_update_goals" ON goals FOR UPDATE
  USING (public.get_my_role() IN ('Admin', 'Manager'));

-- Employee can INSERT their own goals (needed for add goal action)
-- Only add if not already existing from prior migrations
CREATE POLICY "employee_insert_own_goals" ON goals FOR INSERT
  WITH CHECK (
    sheet_id IN (SELECT id FROM goal_sheets WHERE employee_id = auth.uid())
  );

-- Employee can DELETE their own non-shared goals
CREATE POLICY "employee_delete_own_goals" ON goals FOR DELETE
  USING (
    sheet_id IN (SELECT id FROM goal_sheets WHERE employee_id = auth.uid())
    AND is_shared_kpi = FALSE
  );
