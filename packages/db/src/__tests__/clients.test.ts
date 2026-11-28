import { afterEach, describe, expect, it, vi } from 'vitest';
import { createUserClient } from '../index';

describe('createUserClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the user access token so RLS applies to the query', async () => {
    const fetchMock = vi.fn(async () => new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);

    const client = createUserClient('https://example.supabase.co', 'anon-key', 'user-token');
    await client.from('venues').select('id');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(url)).toContain('/rest/v1/venues');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer user-token');
  });
});
