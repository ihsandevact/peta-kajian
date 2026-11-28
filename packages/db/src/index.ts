import { createClient, type SupabaseClientOptions } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type { Database, Json, Tables, TablesInsert, TablesUpdate, Enums } from './database.types';

export type TypedSupabaseClient = ReturnType<typeof createClient<Database>>;

/** Storage that persists the auth session (e.g. SecureStore on mobile). */
export type AuthStorage = NonNullable<SupabaseClientOptions<'public'>['auth']>['storage'];

/**
 * Client for an app that owns its session: it persists and refreshes the
 * token through `storage`. Used by the mobile app.
 */
export function createAppClient(url: string, anonKey: string, storage: AuthStorage): TypedSupabaseClient {
  return createClient<Database>(url, anonKey, {
    auth: {
      storage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Client that acts as the user behind `accessToken`, so RLS applies to every
 * query. Used on the server (Hono) for requests carrying a Bearer token. It
 * never stores or refreshes the session.
 */
export function createUserClient(url: string, anonKey: string, accessToken: string): TypedSupabaseClient {
  return createClient<Database>(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
