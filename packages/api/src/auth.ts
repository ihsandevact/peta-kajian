import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr';
import type { User } from '@supabase/supabase-js';
import { createUserClient, type Database, type TypedSupabaseClient } from '@peta-kajian/db';

/** The signed-in user and a Supabase client acting as them (RLS applies). */
export interface AuthContext {
  user: User;
  db: TypedSupabaseClient;
}

export interface AuthResult {
  auth: AuthContext | null;
  /** Set-Cookie values to forward, e.g. when a cookie session was refreshed. */
  setCookies: string[];
}

/** Turns a request into the caller's identity. Swappable in tests. */
export type AuthResolver = (request: Request) => Promise<AuthResult>;

export interface SupabaseAuthConfig {
  url: string;
  anonKey: string;
}

function configFromEnv(): SupabaseAuthConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set for the API');
  }
  return { url, anonKey };
}

function bearerToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

/**
 * Resolves the caller from either
 * - `Authorization: Bearer <access token>` (mobile app), or
 * - the Supabase session cookies set by @supabase/ssr (web app).
 * The token is verified with Supabase Auth (`auth.getUser`), never just decoded.
 */
export function supabaseAuthResolver(config?: SupabaseAuthConfig): AuthResolver {
  return async (request) => {
    const { url, anonKey } = config ?? configFromEnv();

    const token = bearerToken(request);
    if (token) {
      const db = createUserClient(url, anonKey, token);
      const { data, error } = await db.auth.getUser(token);
      return { auth: error || !data.user ? null : { user: data.user, db }, setCookies: [] };
    }

    const cookieHeader = request.headers.get('cookie');
    if (!cookieHeader) return { auth: null, setCookies: [] };

    const setCookies: string[] = [];
    const db = createServerClient<Database>(url, anonKey, {
      cookies: {
        getAll: () => parseCookieHeader(cookieHeader).map(({ name, value }) => ({ name, value: value ?? '' })),
        setAll: (cookies) => {
          for (const { name, value, options } of cookies) setCookies.push(serializeCookieHeader(name, value, options));
        },
      },
    }) as unknown as TypedSupabaseClient;
    const { data, error } = await db.auth.getUser();
    return { auth: error || !data.user ? null : { user: data.user, db }, setCookies };
  };
}
