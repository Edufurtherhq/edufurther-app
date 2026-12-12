import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { platformWrapFixture, publicPlatformWrapFixture } from '@/lib/api/mock/platformWrap';

const h = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock('./http', () => ({ api: { GET: h.GET } }));
vi.mock('./session', () => ({
  useSession: () => ({ status: 'present', userId: 'me' }),
  sessionKey: () => 'me',
}));

const { usePlatformWrap, usePublicPlatformWrap } = await import('./platformWrap');

const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) });
const fail = (status: number, headers: Record<string, string> = {}) => ({
  error: {},
  response: new Response(null, { status, headers }),
});

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  client = new QueryClient();
  h.GET.mockReset();
});

describe('usePlatformWrap (signed in)', () => {
  it('reads /wraps/{key}/platform for the edition', async () => {
    h.GET.mockResolvedValue(ok(platformWrapFixture()));
    const { result } = renderHook(() => usePlatformWrap('platform_2026', 'me'), { wrapper });
    await waitFor(() => expect(result.current.data).not.toBeNull());
    expect(h.GET).toHaveBeenCalledWith('/api/v1/wraps/{key}/platform', {
      params: { path: { key: 'platform_2026' } },
      signal: expect.any(AbortSignal),
    });
    expect(result.current.data!.audience).toBe('member');
  });

  it('reads a 404 (switch off) as none, not an error', async () => {
    h.GET.mockResolvedValue(fail(404));
    const { result } = renderHook(() => usePlatformWrap('platform_2026', 'me'), { wrapper });
    await waitFor(() => expect(result.current.none).toBe(true));
    expect(result.current.error).toBeNull();
  });

  it('asks nothing without a key', () => {
    renderHook(() => usePlatformWrap(null, 'me'), { wrapper });
    expect(h.GET).not.toHaveBeenCalled();
  });
});

describe('usePublicPlatformWrap', () => {
  it('reads /wraps/public/{year} with no mentee names', async () => {
    h.GET.mockResolvedValue(ok(platformWrapFixture()));
    const { result } = renderHook(() => usePublicPlatformWrap(2026), { wrapper });
    await waitFor(() => expect(result.current.data).not.toBeNull());
    expect(h.GET).toHaveBeenCalledWith('/api/v1/wraps/public/{year}', {
      params: { path: { year: 2026 } },
      signal: expect.any(AbortSignal),
    });
    expect(result.current.data!.content.quotes.every((q) => q.firstName === null)).toBe(true);
  });

  it('reads a 404 as none', async () => {
    h.GET.mockResolvedValue(fail(404));
    const { result } = renderHook(() => usePublicPlatformWrap(2026), { wrapper });
    await waitFor(() => expect(result.current.none).toBe(true));
  });

  it('a long Retry-After is not retried by itself; Try again waits it out, then asks once', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      h.GET.mockResolvedValueOnce(fail(429, { 'Retry-After': '120' }));
      const { result } = renderHook(() => usePublicPlatformWrap(2026), { wrapper });
      await waitFor(() => expect(result.current.error?.kind).toBe('rateLimited'));
      expect(result.current.error?.retryAfter).toBe(120);
      expect(h.GET).toHaveBeenCalledTimes(1);

      h.GET.mockResolvedValue(ok(publicPlatformWrapFixture()));
      act(() => result.current.retry());
      // Pressed early: loading while it waits, and nothing asked yet.
      expect(result.current.waiting).toBe(true);
      expect(result.current.isLoading).toBe(true);
      act(() => result.current.retry());
      expect(h.GET).toHaveBeenCalledTimes(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(120_000);
      });
      await waitFor(() => expect(result.current.data).not.toBeNull());
      expect(h.GET).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a short Retry-After is waited out and retried once by itself', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      h.GET.mockResolvedValueOnce(fail(429, { 'Retry-After': '5' }));
      h.GET.mockResolvedValueOnce(ok(publicPlatformWrapFixture()));
      const { result } = renderHook(() => usePublicPlatformWrap(2026), { wrapper });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4_000);
      });
      expect(h.GET).toHaveBeenCalledTimes(1);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2_000);
      });
      await waitFor(() => expect(result.current.data).not.toBeNull());
      expect(h.GET).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
