-- pgTAP tests for migrations 20261128120000_protect_user_roles_columns.sql
-- and 20261128120100_restrict_user_roles_reads.sql.
-- Run locally: pnpm exec supabase test db
BEGIN;
SELECT plan(14);

-- Fixtures: an admin (by role), a regular user with a row, and a new user
-- without a row yet. Created as postgres, so RLS and the trigger allow it.
INSERT INTO auth.users (id, email, aud, role)
VALUES
  ('a0000000-0000-0000-0000-000000000001', 'admin@test.local', 'authenticated', 'authenticated'),
  ('b0000000-0000-0000-0000-000000000002', 'user@test.local', 'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-000000000003', 'new@test.local', 'authenticated', 'authenticated');

INSERT INTO public.user_roles (user_id, role, is_trusted, email, whatsapp_number)
VALUES
  ('a0000000-0000-0000-0000-000000000001', 'admin', true, 'admin@test.local', null),
  ('b0000000-0000-0000-0000-000000000002', 'user', false, 'user@test.local', '0812000000');

-- ---------------------------------------------------------------- anon
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);

SELECT is_empty(
  $$ SELECT * FROM public.user_roles $$,
  'anon cannot read any user_roles rows (no more public read)'
);

-- ---------------------------------------------------------------- regular user
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000002","role":"authenticated"}', true);

SELECT results_eq(
  $$ SELECT user_id::text FROM public.user_roles $$,
  $$ VALUES ('b0000000-0000-0000-0000-000000000002') $$,
  'a user reads only their own row'
);

SELECT throws_ok(
  $$ UPDATE public.user_roles SET role = 'admin' WHERE user_id = 'b0000000-0000-0000-0000-000000000002' $$,
  '42501', NULL,
  'a user cannot promote themselves to admin'
);

SELECT throws_ok(
  $$ UPDATE public.user_roles SET is_trusted = true WHERE user_id = 'b0000000-0000-0000-0000-000000000002' $$,
  '42501', NULL,
  'a user cannot mark themselves trusted'
);

SELECT throws_ok(
  $$ UPDATE public.user_roles SET request_status = 'approved' WHERE user_id = 'b0000000-0000-0000-0000-000000000002' $$,
  '42501', NULL,
  'a user cannot approve their own contributor request'
);

SELECT lives_ok(
  $$ UPDATE public.user_roles
       SET request_status = 'pending', community_name = 'Komunitas Uji', whatsapp_number = '0812999999',
           request_note = 'mohon akses', requested_at = now()
     WHERE user_id = 'b0000000-0000-0000-0000-000000000002' $$,
  'a user can still submit a contributor request'
);

-- Same shape as requestContributorAccess() in apps/web/src/app/actions/kajian.ts:
-- an upsert that resends the unchanged role.
SELECT lives_ok(
  $$ INSERT INTO public.user_roles (user_id, role, request_status, community_name)
     VALUES ('b0000000-0000-0000-0000-000000000002', 'user', 'pending', 'Komunitas Uji 2')
     ON CONFLICT (user_id) DO UPDATE
       SET role = EXCLUDED.role, request_status = EXCLUDED.request_status, community_name = EXCLUDED.community_name $$,
  'the contributor-request upsert with an unchanged role works'
);

SELECT throws_ok(
  $$ INSERT INTO public.user_roles (user_id, role)
     VALUES ('b0000000-0000-0000-0000-000000000002', 'admin')
     ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role $$,
  '42501', NULL,
  'an upsert cannot be used to change the role'
);

SELECT is(
  (SELECT count(*)::int FROM public.user_roles WHERE user_id = 'a0000000-0000-0000-0000-000000000001'),
  0,
  'a user cannot see the admin row'
);

-- ---------------------------------------------------------------- new user (sign-up insert)
SELECT set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000003","role":"authenticated"}', true);

SELECT throws_ok(
  $$ INSERT INTO public.user_roles (user_id, role) VALUES ('c0000000-0000-0000-0000-000000000003', 'admin') $$,
  '42501', NULL,
  'a new user cannot insert their row as admin'
);

SELECT lives_ok(
  $$ INSERT INTO public.user_roles (user_id, email, role, is_trusted)
     VALUES ('c0000000-0000-0000-0000-000000000003', 'new@test.local', 'user', false) $$,
  'the sign-up insert from auth/callback still works'
);

-- ---------------------------------------------------------------- admin
SELECT set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

SELECT is(
  (SELECT count(*)::int FROM public.user_roles),
  3,
  'an admin reads every row'
);

SELECT lives_ok(
  $$ UPDATE public.user_roles
       SET role = 'kontributor', is_trusted = true, request_status = 'approved', reviewed_at = now(),
           reviewed_by = 'a0000000-0000-0000-0000-000000000001'
     WHERE user_id = 'b0000000-0000-0000-0000-000000000002' $$,
  'an admin can approve a contributor'
);

-- ---------------------------------------------------------------- service role
SET LOCAL ROLE service_role;
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true);

SELECT lives_ok(
  $$ UPDATE public.user_roles SET role = 'user' WHERE user_id = 'c0000000-0000-0000-0000-000000000003' $$,
  'service_role (server-side admin client) is not blocked'
);

SELECT * FROM finish();
ROLLBACK;
