import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';

/** Error body every route returns on failure, so clients handle one shape. */
export interface ApiError {
  error: { code: string; message: string };
}

export const API_BASE_PATH = '/api/v1';

/**
 * Builds the Hono app served under /api/v1. Routes are chained so their types
 * flow into `AppType`, which the typed client (`hc`) uses.
 */
export function createApp() {
  const app = new Hono().basePath(API_BASE_PATH);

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

  return app.get('/health', (c) =>
    c.json({ status: 'ok' as const, service: 'peta-kajian-api', version: 'v1', time: new Date().toISOString() }),
  );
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
