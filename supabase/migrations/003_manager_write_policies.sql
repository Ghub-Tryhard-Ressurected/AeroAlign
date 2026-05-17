-- =============================================================
-- AeroAlign · Migration 003 · Manager write policies
-- Run in Supabase SQL Editor
-- =============================================================

-- Managers need UPDATE on goal_sheets to approve / return
CREATE POLICY "manager_update_team_sheets" ON goal_sheets FOR UPDATE
  USING (
    employee_id IN (
      SELECT id FROM public.users WHERE manager_id = auth.uid()
    )
  );
