import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const GET = vi.fn();
vi.mock('./http', () => ({ api: { GET: (...a: unknown[]) => GET(...a) } }));
vi.mock('./session', () => ({
  useSession: () => ({ status: 'none' }),
  sessionKey: () => 'none',
}));

const { useMentorProfile, useMentorTopics, useOwnMentorProfile } = await import('./profile');

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

beforeEach(() => {
  GET.mockReset();
});

/** /me answers with `me`; the profile read never lands (the handle is what's checked). */
const meReplies = (me: unknown) =>
  GET.mockImplementation((path: string) =>
    path === '/api/v1/me' ? Promise.resolve(me) : new Promise(() => {}),
  );
const handleAskedFor = () =>
  GET.mock.calls
    .filter(([path]) => path === '/api/v1/mentors/{handle}')
    .map(([, o]) => (o as { params: { path: { handle: string } } }).params.path.handle);

describe('useMentorProfile', () => {
  it('makes no request without a handle', async () => {
    const { result } = renderHook(() => useMentorProfile(null), { wrapper });
    await new Promise((r) => setTimeout(r, 20));
    expect(GET).not.toHaveBeenCalled();
    expect(result.current.data).toBeNull();
  });
});

describe('useOwnMentorProfile', () => {
  it('a /me with no handle reads the profile by the user’s id (new accounts have no slug)', async () => {
    meReplies({ data: { slug: null, profile: null }, response: { ok: true, status: 200 } });
    const { result } = renderHook(() => useOwnMentorProfile('u1'), { wrapper });
    await waitFor(() => expect(handleAskedFor()).toEqual(['u1']));
    expect(result.current.handle).toBe('u1');
  });

  it('with a slug, the profile is read by it', async () => {
    meReplies({ data: { slug: 'ada-obi', profile: null }, response: { ok: true, status: 200 } });
    const { result } = renderHook(() => useOwnMentorProfile('u1'), { wrapper });
    await waitFor(() => expect(handleAskedFor()).toEqual(['ada-obi']));
    expect(result.current.handle).toBe('ada-obi');
  });

  it('Try again after /me failed asks /me again, never /mentors/null', async () => {
    meReplies({ data: undefined, error: {}, response: { ok: false, status: 500 } });
    const { result } = renderHook(() => useOwnMentorProfile('u1'), { wrapper });
    // The read retries once on its own first (retryOnce).
    await waitFor(() => expect(result.current.error).not.toBeNull(), { timeout: 5000 });
    const calls = GET.mock.calls.length;
    act(() => result.current.retry());
    await waitFor(() => expect(GET.mock.calls.length).toBeGreaterThan(calls));
    expect(handleAskedFor()).toEqual([]);
  });
});

describe('useMentorTopics', () => {
  it('is loading, never empty, until the profile lands', async () => {
    meReplies({ data: { slug: 'ada-obi', profile: null }, response: { ok: true, status: 200 } });
    const { result } = renderHook(() => useMentorTopics('u1'), { wrapper });
    await waitFor(() => expect(handleAskedFor()).toEqual(['ada-obi']));
    expect(result.current).toMatchObject({ data: null, isLoading: true, error: null });
  });

  it('a failed /me is an error, not an empty list', async () => {
    meReplies({ data: undefined, error: {}, response: { ok: false, status: 500 } });
    const { result } = renderHook(() => useMentorTopics('u1'), { wrapper });
    await waitFor(() => expect(result.current.error).not.toBeNull(), { timeout: 5000 });
    expect(result.current).toMatchObject({ data: null, isLoading: false });
  });
});
