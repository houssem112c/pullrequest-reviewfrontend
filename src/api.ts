import type { DashboardData, ReviewDetail, ReviewListData } from './types';
import type { GithubSessionResponse } from './types';

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
      ...init?.headers
    }
  });
  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('reviewpilot:unauthorized'));
    }
    const body = await response.json().catch(() => null) as { message?: string | string[] } | null;
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new Error(message ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  session: () => request<GithubSessionResponse>('/auth/session'),
  githubLoginUrl: () => `${API_BASE}/auth/github`,
  logout: () => request<{ loggedOut: boolean }>('/auth/logout', { method: 'POST' }),
  dashboard: () => request<DashboardData>('/api/dashboard'),
  reviews: (options: { search?: string; status?: string; page?: number } = {}) => {
    const query = new URLSearchParams();
    if (options.search) query.set('search', options.search);
    if (options.status) query.set('status', options.status);
    if (options.page) query.set('page', String(options.page));
    return request<ReviewListData>(`/api/reviews?${query.toString()}`);
  },
  review: (id: string) => request<ReviewDetail>(`/api/reviews/${encodeURIComponent(id)}`),
  feedback: (reviewId: string, findingId: string, helpful: boolean) =>
    request(`/api/reviews/${encodeURIComponent(reviewId)}/findings/${encodeURIComponent(findingId)}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ helpful })
    })
};

export function getStatusTotal(data: DashboardData, status: string): number {
  return data.reviewsByStatus.find((item) => item.status === status)?.count ?? 0;
}
