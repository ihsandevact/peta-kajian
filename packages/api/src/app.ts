import { Hono, type MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { supabaseAuthResolver, type AuthContext, type AuthResolver } from './auth';
import { resolveUserRole } from './services/roles';

/** Error body every route returns on failure, so clients handle one shape. */
export interface ApiError {
  error: { code: string; message: string };
}

export const API_BASE_PATH = '/api/v1';

type Env = { Variables: { auth: AuthContext } };

export interface CreateAppOptions {
  /** How requests are authenticated. Defaults to Supabase (Bearer token or cookies). */
  resolveAuth?: AuthResolver;
}

/**
 * Builds the Hono app served under /api/v1. Routes are chained so their types
 * flow into `AppType`, which the typed client (`hc`) uses.
 */
export function createApp(options: CreateAppOptions = {}) {
  const resolveAuth = options.resolveAuth ?? supabaseAuthResolver();

  /** Rejects the request with 401 unless it carries a valid Supabase session. */
  const requireAuth: MiddlewareHandler<Env> = async (c, next) => {
    const { auth, setCookies } = await resolveAuth(c.req.raw);
    if (!auth) {
      throw new HTTPException(401, { message: 'Sign in required (missing, invalid or expired session)' });
    }
    c.set('auth', auth);
    await next();
    for (const cookie of setCookies) c.res.headers.append('Set-Cookie', cookie);
  };

  const app = new Hono<Env>().basePath(API_BASE_PATH);

  app.notFound((c) =>
    c.json<ApiError>({ error: { code: 'not_found', message: `No route for ${c.req.method} ${c.req.path}` } }, 404),
  );

  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.json<ApiError>({ error: { code: codeForStatus(err.status), message: err.message } }, err.status);
    }
    console.error('[api] unhandled error', err);
    return c.json<ApiError>({ error: { code: 'internal_error', message: 'Internal server error' } }, 500);
  });

  return app
    .get('/health', (c) =>
      c.json({ status: 'ok' as const, service: 'peta-kajian-api', version: 'v1', time: new Date().toISOString() }),
    )
    .get('/me', requireAuth, async (c) => {
      const { user, db } = c.get('auth');
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const role = await resolveUserRole(db, user.id);
      return c.json({
        id: user.id,
        email: user.email ?? null,
        name: stringOrNull(meta.full_name) ?? stringOrNull(meta.name),
        avatarUrl: stringOrNull(meta.avatar_url) ?? stringOrNull(meta.picture),
        ...role,
      });
    });
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function codeForStatus(status: number): string {
  switch (status) {
    case 400:
      return 'bad_request';
    case 401:
      return 'unauthorized';
    case 403:
      return 'forbidden';
    case 404:
      return 'not_found';
    case 409:
      return 'conflict';
    case 422:
      return 'unprocessable';
    default:
      return status >= 500 ? 'internal_error' : 'error';
  }
}

export const app = createApp();

export type AppType = typeof app;
