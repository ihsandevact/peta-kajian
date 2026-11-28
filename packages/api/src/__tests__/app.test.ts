import { describe, expect, it } from 'vitest';
import { HTTPException } from 'hono/http-exception';
import { app, createApp } from '../app';
import { createApiClient } from '../client';

describe('api app', () => {
  it('GET /api/v1/health returns ok', async () => {
    const res = await app.request('/api/v1/health');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ status: 'ok', service: 'peta-kajian-api', version: 'v1' });
    expect(Number.isNaN(Date.parse(body.time))).toBe(false);
  });

  it('unknown routes return a JSON 404', async () => {
    const res = await app.request('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: 'not_found', message: 'No route for GET /api/v1/does-not-exist' },
    });
  });

  it('routes outside /api/v1 are not handled', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(404);
  });

  it('maps HTTPException to its status and unknown errors to a generic 500', async () => {
    const testApp = createApp();
    testApp.get('/forbidden', () => {
      throw new HTTPException(403, { message: 'Bukan kontributor' });
    });
    testApp.get('/boom', () => {
      throw new Error('database password leaked in message');
    });

    const forbidden = await testApp.request('/api/v1/forbidden');
    expect(forbidden.status).toBe(403);
    expect(await forbidden.json()).toEqual({ error: { code: 'forbidden', message: 'Bukan kontributor' } });

    const boom = await testApp.request('/api/v1/boom');
    expect(boom.status).toBe(500);
    // Internal error details must not reach the client.
    expect(await boom.json()).toEqual({ error: { code: 'internal_error', message: 'Internal server error' } });
  });

  it('typed client calls the health route', async () => {
    const client = createApiClient('http://localhost', {
      fetch: (input: RequestInfo | URL, init?: RequestInit) => app.fetch(new Request(input, init)),
    });
    const res = await client.api.v1.health.$get();
    expect(res.ok).toBe(true);
    const body = await res.json();
    expect(body.status).toBe('ok');
  });
});
