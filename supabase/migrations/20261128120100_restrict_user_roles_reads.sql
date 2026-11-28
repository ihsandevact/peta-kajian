-- Restrict reads on public.user_roles to the row owner.
--
-- "Allow public read on user_roles" (USING true) let anyone, including anon,
-- read every user's email, WhatsApp number, community and request note.
-- Admins keep full access through "Admins can manage all user_roles".
--
-- Deploy order: apply only after the web app reads roles with the user's
-- session (apps/web/src/lib/services/admin.ts, commit cc15f59). Older web
-- builds read user_roles with the session-less anon client and would see
-- every user as role 'user'.

-- Reads: own row only (admins are covered by "Admins can manage all user_roles").
DROP POLICY IF EXISTS "Allow public read on user_roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can read their own role row" ON public.user_roles;
CREATE POLICY "Users can read their own role row" ON public.user_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
