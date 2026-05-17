-- =============================================================
-- AeroAlign · RLS Fix — Run in Supabase SQL Editor
-- Fixes: recursive policy breaking all public.users reads
-- =============================================================

-- 1. Create a SECURITY DEFINER function that reads the role
--    without triggering RLS recursion.
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT AS $$
  SELECT role::TEXT FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 2. Drop all policies that used the recursive subquery
DROP POLICY IF EXISTS "admins_see_all_users"   ON users;
DROP POLICY IF EXISTS "admin_all_sheets"        ON goal_sheets;
DROP POLICY IF EXISTS "admin_all_goals"         ON goals;
DROP POLICY IF EXISTS "admin_all_comments"      ON checkin_comments;
DROP POLICY IF EXISTS "admin_reads_audit"       ON audit_ledger;
DROP POLICY IF EXISTS "admin_all_notifications" ON notifications;
DROP POLICY IF EXISTS "admins_manage_cycles"    ON cycles;

-- 3. Re-create using the non-recursive function
CREATE POLICY "admins_see_all_users"   ON users             FOR ALL USING (get_my_role() = 'Admin');
CREATE POLICY "admin_all_sheets"       ON goal_sheets        FOR ALL USING (get_my_role() = 'Admin');
CREATE POLICY "admin_all_goals"        ON goals              FOR ALL USING (get_my_role() = 'Admin');
CREATE POLICY "admin_all_comments"     ON checkin_comments   FOR ALL USING (get_my_role() = 'Admin');
CREATE POLICY "admin_reads_audit"      ON audit_ledger       FOR SELECT USING (get_my_role() = 'Admin');
CREATE POLICY "admin_all_notifications" ON notifications     FOR ALL USING (get_my_role() = 'Admin');
CREATE POLICY "admins_manage_cycles"   ON cycles             FOR ALL USING (get_my_role() = 'Admin');

-- 4. Verify: should return your 3 rows
SELECT full_name, email, role FROM public.users ORDER BY role;
