import type { User } from '@supabase/supabase-js';
import type { TypedSupabaseClient } from '@peta-kajian/db';

interface FakeDbOptions {
  isAdmin?: boolean;
  row?: { role: string; is_trusted: boolean; request_status: string } | null;
  sessionCount?: number;
  failWith?: Error;
}

/**
 * Minimal stand-in for the Supabase client: just the calls resolveUserRole
 * makes (rpc is_admin_user, user_roles row, study_sessions count).
 */
export function fakeDb({ isAdmin = false, row = null, sessionCount = 0, failWith }: FakeDbOptions = {}) {
  const error = failWith ?? null;
  return {
    rpc: async () => ({ data: failWith ? null : isAdmin, error }),
    from: (table: string) => ({
      select: () => ({
        eq: () =>
          table === 'user_roles'
            ? { maybeSingle: async () => ({ data: row, error: null }) }
            : Promise.resolve({ count: sessionCount, error: null }),
      }),
    }),
  } as unknown as TypedSupabaseClient;
}

export function fakeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'b0000000-0000-0000-0000-000000000002',
    email: 'jamaah@test.local',
    app_metadata: {},
    user_metadata: { full_name: 'Jamaah Uji', avatar_url: 'https://example.com/a.png' },
    aud: 'authenticated',
    created_at: '2026-11-28T00:00:00Z',
    ...overrides,
  } as User;
}
