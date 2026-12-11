import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
  useFeatureRequest,
  useFeatureRequests,
  useHelpArticle,
  useHelpIndex,
  useHelpSearch,
  useWhatsNew,
} from './help';

const fetchMock = vi.fn<typeof fetch>();

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
const urls = () => fetchMock.mock.calls.map(([u]) => String(u));

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => ok({ ok: true }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('the help hooks call this app’s own routes', () => {
  it.each<[string, () => { data: unknown; error: unknown }, string]>([
    ['useHelpIndex', () => useHelpIndex('mentee'), '/api/help/sections?role=mentee'],
    ['useHelpArticle', () => useHelpArticle('aB1', 'mentor'), '/api/help/articles/aB1?role=mentor'],
    [
      'useHelpSearch',
      () => useHelpSearch('  sign   in ', 'mentee'),
      '/api/help/search?q=sign+in&role=mentee',
    ],
    [
      'useFeatureRequests',
      () => useFeatureRequests('new', 'mentor'),
      '/api/help/requests?sort=new&role=mentor',
    ],
    [
      'useFeatureRequest',
      () => useFeatureRequest('rK1', 'mentee'),
      '/api/help/requests/rK1?role=mentee',
    ],
    ['useWhatsNew', () => useWhatsNew('mentor'), '/api/help/whats-new?role=mentor'],
  ])('%s', async (_, hook, url) => {
    const { result } = renderHook(hook, { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ ok: true }));
    expect(urls()).toEqual([url]);
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({ credentials: 'same-origin' });
    expect(result.current.error).toBeNull();
  });

  it('waits for the role, the key, and two characters of search', () => {
    renderHook(() => useHelpIndex(null), { wrapper });
    renderHook(() => useHelpArticle('aB1', null), { wrapper });
    renderHook(() => useHelpArticle('', 'mentee'), { wrapper });
    renderHook(() => useHelpSearch(' a ', 'mentee'), { wrapper });
    renderHook(() => useFeatureRequest('', 'mentee'), { wrapper });
    renderHook(() => useFeatureRequest('rK1', null), { wrapper });
    renderHook(() => useFeatureRequests('top', null), { wrapper });
    renderHook(() => useWhatsNew(null), { wrapper });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('an article this role can’t see: notFound, and no retry', async () => {
    fetchMock.mockImplementation(async () => new Response('{}', { status: 404 }));
    const { result } = renderHook(() => useHelpArticle('aB1', 'mentee'), { wrapper });
    await waitFor(() => expect(result.current.error?.kind).toBe('notFound'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.data).toBeNull();
  });

  it('a failed answer’s body is released, so the request ends (a held one never settles)', async () => {
    const res = new Response('{"error":401}', { status: 401 });
    fetchMock.mockImplementation(async () => res);
    const { result } = renderHook(() => useHelpIndex('mentee'), { wrapper });
    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(res.bodyUsed || res.body?.locked).toBeTruthy();
  });

  it('rate-limited (503 + Retry-After): a server error, not asked again at once; retry() asks', async () => {
    fetchMock.mockImplementation(
      async () => new Response('{}', { status: 503, headers: { 'retry-after': '30' } }),
    );
    const { result } = renderHook(() => useWhatsNew('mentee'), { wrapper });
    await waitFor(() => expect(result.current.error?.kind).toBe('server'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    result.current.retry();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it('any other server error is tried once more', async () => {
    fetchMock.mockImplementation(async () => new Response('{}', { status: 502 }));
    const { result } = renderHook(() => useWhatsNew('mentee'), { wrapper });
    await waitFor(() => expect(result.current.error?.kind).toBe('server'), { timeout: 5000 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('loading while it asks', () => {
    fetchMock.mockImplementation(() => new Promise(() => {}));
    const { result } = renderHook(() => useFeatureRequests('top', 'mentee'), { wrapper });
    expect(result.current.isLoading).toBe(true);
  });
});
