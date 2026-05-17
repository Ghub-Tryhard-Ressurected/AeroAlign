-- =============================================================
-- AeroAlign · Migration 001 · Initial Schema
-- Run this entire file in Supabase SQL Editor (Dashboard > SQL Editor)
-- =============================================================

-- EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================
-- ENUMS
-- =============================================================
CREATE TYPE user_role      AS ENUM ('Employee', 'Manager', 'Admin');
CREATE TYPE uom_type       AS ENUM ('Numeric', 'Percentage', 'Timeline', 'Zero');
CREATE TYPE goal_direction AS ENUM ('HigherBetter', 'LowerBetter');
CREATE TYPE goal_status    AS ENUM ('Not Started', 'On Track', 'Completed');
CREATE TYPE approval_state AS ENUM (
  'Draft',
  'Pending Approval',
  'Approved',
  'Returned for Rework'
);

-- =============================================================
-- USERS (extends Supabase auth.users)
-- =============================================================
CREATE TABLE users (
  id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name    TEXT NOT NULL,
  email        TEXT UNIQUE NOT NULL,
  role         user_role NOT NULL DEFAULT 'Employee',
  manager_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  department   TEXT NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================
-- CYCLES (quarterly window enforcement)
-- =============================================================
CREATE TABLE cycles (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,          -- e.g. 'Goal Setting 2026'
  phase         TEXT NOT NULL,          -- 'Goal Setting' | 'Q1' | 'Q2' | 'Q3' | 'Q4'
  window_open   TIMESTAMPTZ NOT NULL,
  window_close  TIMESTAMPTZ NOT NULL,
  -- is_active is computed in the cycles_view below (NOW() is not immutable)
  created_by    UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================
-- GOAL SHEETS (one per employee per cycle)
-- =============================================================
CREATE TABLE goal_sheets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id   UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  cycle_id      UUID REFERENCES cycles(id) ON DELETE RESTRICT NOT NULL,
  state         approval_state NOT NULL DEFAULT 'Draft',
  rework_note   TEXT,
  is_locked     BOOLEAN DEFAULT FALSE,
  submitted_at  TIMESTAMPTZ,
  reviewed_at   TIMESTAMPTZ,
  UNIQUE(employee_id, cycle_id)
);

-- =============================================================
-- GOALS
-- =============================================================
CREATE TABLE goals (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sheet_id            UUID REFERENCES goal_sheets(id) ON DELETE CASCADE NOT NULL,
  thrust_area         TEXT NOT NULL,
  title               TEXT NOT NULL,
  description         TEXT,
  uom                 uom_type NOT NULL,
  direction           goal_direction,
  target_value        NUMERIC,
  target_date         DATE,
  actual_achievement  NUMERIC DEFAULT 0,
  actual_date         DATE,
  weightage           INT NOT NULL,
  status              goal_status NOT NULL DEFAULT 'Not Started',
  parent_kpi_id       UUID REFERENCES goals(id) ON DELETE SET NULL,
  is_shared_kpi       BOOLEAN DEFAULT FALSE,
  created_at          TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT chk_min_weightage CHECK (weightage >= 10),

  CONSTRAINT chk_direction_required CHECK (
    (uom IN ('Numeric', 'Percentage') AND direction IS NOT NULL) OR
    (uom IN ('Timeline', 'Zero'))
  ),

  CONSTRAINT chk_valid_target CHECK (
    (uom IN ('Numeric', 'Percentage', 'Zero') AND target_value IS NOT NULL) OR
    (uom = 'Timeline' AND target_date IS NOT NULL)
  )
);

-- =============================================================
-- CHECK-IN COMMENTS
-- =============================================================
CREATE TABLE checkin_comments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sheet_id    UUID REFERENCES goal_sheets(id) ON DELETE CASCADE NOT NULL,
  manager_id  UUID REFERENCES users(id) ON DELETE RESTRICT NOT NULL,
  cycle_id    UUID REFERENCES cycles(id) ON DELETE RESTRICT NOT NULL,
  comment     TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================
-- AUDIT LEDGER
-- =============================================================
CREATE TABLE audit_ledger (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id       UUID REFERENCES goals(id) ON DELETE CASCADE NOT NULL,
  sheet_id      UUID REFERENCES goal_sheets(id) ON DELETE CASCADE NOT NULL,
  modified_by   UUID REFERENCES users(id) ON DELETE RESTRICT NOT NULL,
  field_changed TEXT NOT NULL,
  old_value     TEXT,
  new_value     TEXT,
  reason        TEXT,
  changed_at    TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================
-- NOTIFICATIONS
-- =============================================================
CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  type        TEXT NOT NULL,
  message     TEXT NOT NULL,
  is_read     BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================
-- ROW LEVEL SECURITY
-- =============================================================
ALTER TABLE users             ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_sheets       ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals              ENABLE ROW LEVEL SECURITY;
ALTER TABLE checkin_comments   ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_ledger       ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications      ENABLE ROW LEVEL SECURITY;
ALTER TABLE cycles             ENABLE ROW LEVEL SECURITY;

-- USERS policies
CREATE POLICY "users_self" ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "managers_see_reports" ON users FOR SELECT
  USING (manager_id = auth.uid());

CREATE POLICY "admins_see_all_users" ON users FOR ALL
  USING ((SELECT role FROM users WHERE id = auth.uid()) = 'Admin');

-- CYCLES: everyone can read; only admins can write
CREATE POLICY "everyone_reads_cycles" ON cycles FOR SELECT
  USING (true);

CREATE POLICY "admins_manage_cycles" ON cycles FOR ALL
  USING ((SELECT role FROM users WHERE id = auth.uid()) = 'Admin');

-- GOAL SHEETS
CREATE POLICY "employee_own_sheets" ON goal_sheets FOR ALL
  USING (employee_id = auth.uid());

CREATE POLICY "manager_team_sheets" ON goal_sheets FOR SELECT
  USING (
    employee_id IN (
      SELECT id FROM users WHERE manager_id = auth.uid()
    )
  );

CREATE POLICY "admin_all_sheets" ON goal_sheets FOR ALL
  USING ((SELECT role FROM users WHERE id = auth.uid()) = 'Admin');

-- GOALS
CREATE POLICY "goals_via_sheet" ON goals FOR SELECT
  USING (
    sheet_id IN (
      SELECT id FROM goal_sheets
      WHERE employee_id = auth.uid()
      OR employee_id IN (SELECT id FROM users WHERE manager_id = auth.uid())
    )
  );

CREATE POLICY "employee_own_goals" ON goals FOR ALL
  USING (
    sheet_id IN (
      SELECT id FROM goal_sheets WHERE employee_id = auth.uid()
    )
  );

CREATE POLICY "admin_all_goals" ON goals FOR ALL
  USING ((SELECT role FROM users WHERE id = auth.uid()) = 'Admin');

-- CHECKIN COMMENTS
CREATE POLICY "manager_own_comments" ON checkin_comments FOR ALL
  USING (manager_id = auth.uid());

CREATE POLICY "employee_reads_own_comments" ON checkin_comments FOR SELECT
  USING (
    sheet_id IN (
      SELECT id FROM goal_sheets WHERE employee_id = auth.uid()
    )
  );

CREATE POLICY "admin_all_comments" ON checkin_comments FOR ALL
  USING ((SELECT role FROM users WHERE id = auth.uid()) = 'Admin');

-- AUDIT LEDGER
CREATE POLICY "admin_reads_audit" ON audit_ledger FOR SELECT
  USING ((SELECT role FROM users WHERE id = auth.uid()) = 'Admin');

-- NOTIFICATIONS
CREATE POLICY "user_own_notifications" ON notifications FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "admin_all_notifications" ON notifications FOR ALL
  USING ((SELECT role FROM users WHERE id = auth.uid()) = 'Admin');

-- =============================================================
-- AUDIT TRIGGER (logs changes to locked goals)
-- =============================================================
CREATE OR REPLACE FUNCTION log_locked_goal_change()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT is_locked FROM goal_sheets WHERE id = NEW.sheet_id) = TRUE THEN
    INSERT INTO audit_ledger (
      goal_id, sheet_id, modified_by,
      field_changed, old_value, new_value, changed_at
    ) VALUES (
      NEW.id,
      NEW.sheet_id,
      auth.uid(),
      'actual_achievement',
      OLD.actual_achievement::TEXT,
      NEW.actual_achievement::TEXT,
      NOW()
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER audit_goal_changes
  BEFORE UPDATE ON goals
  FOR EACH ROW
  WHEN (OLD.actual_achievement IS DISTINCT FROM NEW.actual_achievement)
  EXECUTE FUNCTION log_locked_goal_change();

-- =============================================================
-- CYCLES VIEW (computes is_active since NOW() cannot be used
-- in a stored generated column — it is not immutable)
-- =============================================================
CREATE OR REPLACE VIEW cycles_view AS
  SELECT
    *,
    (NOW() BETWEEN window_open AND window_close) AS is_active
  FROM cycles;

