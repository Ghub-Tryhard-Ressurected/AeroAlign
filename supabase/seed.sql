-- =============================================================
-- AeroAlign · Realistic Demo Seed Data
-- Run via: npx supabase db reset
-- =============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Clean existing data
TRUNCATE public.cycles CASCADE;
TRUNCATE public.users CASCADE;
DELETE FROM auth.users;

-- 2. Create Auth Users with static UUIDs (Password: demo123456)
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
VALUES
  -- Admin
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@aeroalign.demo', crypt('demo123456', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  -- Managers
  ('22222222-2222-2222-2222-222222222221', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'manager@aeroalign.demo', crypt('demo123456', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sarah.patel@aeroalign.demo', crypt('demo123456', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  -- Employees
  ('33333333-3333-3333-3333-333333333331', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'employee@aeroalign.demo', crypt('demo123456', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('33333333-3333-3333-3333-333333333332', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'aman.gupta@aeroalign.demo', crypt('demo123456', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'priya.mehta@aeroalign.demo', crypt('demo123456', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('33333333-3333-3333-3333-333333333334', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'neha.joshi@aeroalign.demo', crypt('demo123456', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('33333333-3333-3333-3333-333333333335', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rahul.verma@aeroalign.demo', crypt('demo123456', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')
;

-- 3. Create Public Users Profiles
INSERT INTO public.users (id, full_name, email, role, department, manager_id) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Priya Nair', 'admin@aeroalign.demo', 'Admin', 'HR', NULL),
  ('22222222-2222-2222-2222-222222222221', 'Arjun Sharma', 'manager@aeroalign.demo', 'Manager', 'Sales & Ops', NULL),
  ('22222222-2222-2222-2222-222222222222', 'Sarah Patel', 'sarah.patel@aeroalign.demo', 'Manager', 'Marketing & Support', NULL),
  ('33333333-3333-3333-3333-333333333331', 'Riya Singh', 'employee@aeroalign.demo', 'Employee', 'Sales', '22222222-2222-2222-2222-222222222221'),
  ('33333333-3333-3333-3333-333333333332', 'Aman Gupta', 'aman.gupta@aeroalign.demo', 'Employee', 'Operations', '22222222-2222-2222-2222-222222222221'),
  ('33333333-3333-3333-3333-333333333333', 'Priya Mehta', 'priya.mehta@aeroalign.demo', 'Employee', 'Customer Success', '22222222-2222-2222-2222-222222222222'),
  ('33333333-3333-3333-3333-333333333334', 'Neha Joshi', 'neha.joshi@aeroalign.demo', 'Employee', 'Marketing', '22222222-2222-2222-2222-222222222222'),
  ('33333333-3333-3333-3333-333333333335', 'Rahul Verma', 'rahul.verma@aeroalign.demo', 'Employee', 'Support', '22222222-2222-2222-2222-222222222222')
;

-- 4. Create Active Cycle
INSERT INTO public.cycles (id, name, phase, window_open, window_close, created_by) VALUES
  ('44444444-4444-4444-4444-444444444444', 'Q1 Review 2026', 'Q1', (NOW() - INTERVAL '30 days'), (NOW() + INTERVAL '30 days'), '11111111-1111-1111-1111-111111111111');

-- 5. Create Approved Goal Sheets
INSERT INTO public.goal_sheets (id, employee_id, cycle_id, state) VALUES
  ('55555555-5555-5555-5555-555555555551', '33333333-3333-3333-3333-333333333331', '44444444-4444-4444-4444-444444444444', 'Approved'),
  ('55555555-5555-5555-5555-555555555552', '33333333-3333-3333-3333-333333333332', '44444444-4444-4444-4444-444444444444', 'Approved'),
  ('55555555-5555-5555-5555-555555555553', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444', 'Approved'),
  ('55555555-5555-5555-5555-555555555554', '33333333-3333-3333-3333-333333333334', '44444444-4444-4444-4444-444444444444', 'Approved'),
  ('55555555-5555-5555-5555-555555555555', '33333333-3333-3333-3333-333333333335', '44444444-4444-4444-4444-444444444444', 'Approved')
;

-- 6. Create Parent Shared KPIs (Owned by Admin, but technically just unlinked or linked to an admin sheet)
INSERT INTO public.goal_sheets (id, employee_id, cycle_id, state) VALUES
  ('55555555-5555-5555-5555-555555555550', '11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444', 'Approved');

INSERT INTO public.goals (id, sheet_id, thrust_area, title, uom, direction, target_value, weightage, is_shared_kpi, actual_achievement) VALUES
  ('66666666-6666-6666-6666-666666666660', '55555555-5555-5555-5555-555555555550', 'Revenue', 'Increase Company Revenue by 20%', 'Percentage', 'HigherBetter', 20, 100, true, 18);

-- 7. Create Employee Goals
INSERT INTO public.goals (id, sheet_id, thrust_area, title, uom, direction, target_value, target_date, actual_achievement, weightage, status, parent_kpi_id) VALUES
  -- Riya (Sales) -> Green (On Track)
  ('66666666-6666-6666-6666-666666666661', '55555555-5555-5555-5555-555555555551', 'Sales', 'Increase Pune fan sales by 15%', 'Percentage', 'HigherBetter', 15, NULL, 16, 50, 'On Track', '66666666-6666-6666-6666-666666666660'),
  ('66666666-6666-6666-6666-666666666662', '55555555-5555-5555-5555-555555555551', 'Customer', 'Reduce complaint rate by 20%', 'Percentage', 'HigherBetter', 20, NULL, 10, 50, 'On Track', NULL),
  
  -- Aman (Operations) -> Red (Behind)
  ('66666666-6666-6666-6666-666666666663', '55555555-5555-5555-5555-555555555552', 'Operations', 'Reduce delivery delays by 10%', 'Percentage', 'HigherBetter', 10, NULL, 2, 100, 'Not Started', NULL),

  -- Priya (Customer) -> Green (Completed/On Track)
  ('66666666-6666-6666-6666-666666666664', '55555555-5555-5555-5555-555555555553', 'Customer', 'Reduce complaint rate by 20%', 'Percentage', 'HigherBetter', 20, NULL, 22, 50, 'Completed', NULL),
  ('66666666-6666-6666-6666-666666666665', '55555555-5555-5555-5555-555555555553', 'Support', 'Resolve tickets within 24 hours', 'Zero', NULL, 0, NULL, 0, 50, 'On Track', NULL),

  -- Neha (Marketing) -> Yellow (At Risk)
  ('66666666-6666-6666-6666-666666666666', '55555555-5555-5555-5555-555555555554', 'Marketing', 'Increase campaign conversions by 12%', 'Percentage', 'HigherBetter', 12, NULL, 5, 100, 'On Track', '66666666-6666-6666-6666-666666666660'),

  -- Rahul (Support) -> Red (Behind)
  ('66666666-6666-6666-6666-666666666667', '55555555-5555-5555-5555-555555555555', 'Support', 'Resolve tickets within 24 hours', 'Zero', NULL, 0, NULL, 50, 100, 'Not Started', NULL)
;

-- 8. Add some manager check-in comments
INSERT INTO public.checkin_comments (sheet_id, manager_id, cycle_id, comment) VALUES
  ('55555555-5555-5555-5555-555555555551', '22222222-2222-2222-2222-222222222221', '44444444-4444-4444-4444-444444444444', 'Riya is performing exceptionally well this quarter. Pune sales are exceeding expectations.'),
  ('55555555-5555-5555-5555-555555555553', '22222222-2222-2222-2222-222222222222', '44444444-4444-4444-4444-444444444444', 'Priya has fully completed her complaint reduction targets ahead of schedule.');

-- 9. Add Audit Trail logs
INSERT INTO public.audit_ledger (goal_id, sheet_id, modified_by, field_changed, old_value, new_value, reason) VALUES
  ('66666666-6666-6666-6666-666666666661', '55555555-5555-5555-5555-555555555551', '22222222-2222-2222-2222-222222222221', 'actual_achievement', '10', '16', 'Updated after Q1 sales report'),
  ('66666666-6666-6666-6666-666666666662', '55555555-5555-5555-5555-555555555551', '33333333-3333-3333-3333-333333333331', 'actual_achievement', '5', '10', 'Monthly review'),
  ('66666666-6666-6666-6666-666666666663', '55555555-5555-5555-5555-555555555552', '33333333-3333-3333-3333-333333333332', 'status', 'Not Started', 'At Risk', 'Supply chain issues identified'),
  ('66666666-6666-6666-6666-666666666664', '55555555-5555-5555-5555-555555555553', '22222222-2222-2222-2222-222222222222', 'actual_achievement', '18', '22', 'Final verification completed'),
  ('66666666-6666-6666-6666-666666666664', '55555555-5555-5555-5555-555555555553', '22222222-2222-2222-2222-222222222222', 'status', 'On Track', 'Completed', 'Target successfully hit');
