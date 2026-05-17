-- =============================================================
-- AeroAlign · Migration 004 · M2 Achievement & Check-in RLS
-- Run in Supabase SQL Editor
-- =============================================================

-- 1. Employee can UPDATE their own goals (actual_achievement, actual_date, status)
CREATE POLICY "employee_update_own_goals" ON goals FOR UPDATE
  USING (
    sheet_id IN (SELECT id FROM goal_sheets WHERE employee_id = auth.uid())
  );

-- 2. Manager can INSERT check-in comments
CREATE POLICY "manager_insert_comments" ON checkin_comments FOR INSERT
  WITH CHECK (manager_id = auth.uid());

-- 3. Manager can SELECT their own comments
CREATE POLICY "manager_select_comments" ON checkin_comments FOR SELECT
  USING (manager_id = auth.uid());

-- 4. Employee can SELECT comments on their own sheets
CREATE POLICY "employee_read_own_comments" ON checkin_comments FOR SELECT
  USING (
    sheet_id IN (SELECT id FROM goal_sheets WHERE employee_id = auth.uid())
  );

-- 5. Admin sees all comments
CREATE POLICY "admin_all_comments_m2" ON checkin_comments FOR ALL
  USING (public.get_my_role() = 'Admin');
