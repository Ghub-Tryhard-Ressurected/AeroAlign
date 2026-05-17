-- =============================================================
-- AeroAlign · Migration 005 · Add Foreign Key Indexes
-- Run this entire file in Supabase SQL Editor (Dashboard > SQL Editor)
-- =============================================================

CREATE INDEX IF NOT EXISTS idx_goals_sheet_id ON goals(sheet_id);
CREATE INDEX IF NOT EXISTS idx_goal_sheets_employee_id ON goal_sheets(employee_id);
CREATE INDEX IF NOT EXISTS idx_users_manager_id ON users(manager_id);
