import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { supabaseAuthResolver, type AuthResolver } from '../auth';
import { fakeDb, fakeUser } from './fakes';

const signedOut: AuthResolver = async () => ({ auth: null, setCookies: [] });

describe('GET /api/v1/me', () => {
  it('returns 401 JSON when the caller is not signed in', async () => {
    const res = await createApp({ resolveAuth: signedOut }).request('/api/v1/me');
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: { code: 'unauthorized', message: 'Sign in required (missing, invalid or expired session)' },
    });
  });

  it('returns the profile and role of the signed-in user', async () => {
    const app = createApp({
      resolveAuth: async () => ({
        auth: { user: fakeUser(), db: fakeDb({ row: { role: 'kontributor', is_trusted: false, request_status: 'approved' } }) },
        setCookies: [],
      }),
    });
    const res = await app.request('/api/v1/me');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      id: 'b0000000-0000-0000-0000-000000000002',
      email: 'jamaah@test.local',
      name: 'Jamaah Uji',
      avatarUrl: 'https://example.com/a.png',
      role: 'kontributor',
      isTrusted: false,
      requestStatus: 'approved',
    });
  });

  it('forwards refreshed session cookies to the response', async () => {
    const app = createApp({
      resolveAuth: async () => ({
        auth: { user: fakeUser({ user_metadata: {} }), db: fakeDb() },
        setCookies: ['sb-test-auth-token=new; Path=/; HttpOnly'],
      }),
    });
    const res = await app.request('/api/v1/me');
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toBe('sb-test-auth-token=new; Path=/; HttpOnly');
    expect(await res.json()).toMatchObject({ name: null, avatarUrl: null });
  });

  it('health stays public and never resolves auth', async () => {
    let calls = 0;
    const app = createApp({
      resolveAuth: async () => {
        calls++;
        return { auth: null, setCookies: [] };
      },
    });
    expect((await app.request('/api/v1/health')).status).toBe(200);
    expect(calls).toBe(0);
  });
});

describe('supabaseAuthResolver', () => {
  it('treats a request without token or cookies as signed out, without calling Supabase', async () => {
    const resolve = supabaseAuthResolver({ url: 'http://127.0.0.1:1', anonKey: 'unused' });
    expect(await resolve(new Request('http://localhost/api/v1/me'))).toEqual({ auth: null, setCookies: [] });
  });
});
