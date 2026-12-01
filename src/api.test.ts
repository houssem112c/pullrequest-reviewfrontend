import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('frontend API client', () => {
  it('sends review search and status filters to the backend', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ items: [], total: 0, page: 1, pageSize: 10 }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    await api.reviews({ search: 'reviewpilot', status: 'FAILED', page: 2 });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/reviews?search=reviewpilot&status=FAILED&page=2',
      expect.objectContaining({ credentials: 'include', headers: {} })
    );
  });

  it('surfaces backend errors to the UI', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'Database unavailable' }), {
        status: 503,
        headers: { 'content-type': 'application/json' }
      })
    ));

    await expect(api.dashboard()).rejects.toThrow('Database unavailable');
  });
});
