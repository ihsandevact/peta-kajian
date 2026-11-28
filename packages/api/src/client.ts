import { hc, type ClientRequestOptions } from 'hono/client';
import type { AppType } from './app';

export type { ApiError } from './app';

/**
 * Typed client for the API, shared by web and mobile. `baseUrl` is the site
 * origin (e.g. https://petakajian.my.id); routes already include /api/v1, so
 * calls look like `client.api.v1.health.$get()`.
 */
export function createApiClient(baseUrl: string, options?: ClientRequestOptions) {
  return hc<AppType>(baseUrl, options);
}

export type ApiClient = ReturnType<typeof createApiClient>;
