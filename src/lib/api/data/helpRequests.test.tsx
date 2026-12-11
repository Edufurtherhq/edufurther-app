import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { FeatureRequest, FeatureRequestDetail, FeatureRequestList } from '@/types/help';
import {
  useAddComment,
  useCreateRequest,
  useMyRequestVotes,
  useSimilarRequests,
  useVoteRequest,
} from './helpRequests';
import { keys } from './keys';

const r = (key: string, votes: number): FeatureRequest => ({
  key,
  title: key,
  excerpt: '',
  status: 'review',
  statusLabel: 'Under review',
  statusTone: 'pending',
  type: 'New feature',
  category: 'Sessions',
  votes,
  comments: 0,
  createdAt: null,
});

let qc: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={qc}>{children}</QueryClientProvider>
);
const fetchMock = vi.fn();

function reply(status: number, body: unknown = {}) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  );
}

beforeEach(() => {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  qc.setQueryData<FeatureRequestList>(keys.help.requests('top', 'mentee'), {
    sort: 'top',
    requests: [r('a', 5), r('b', 2)],
  });
  qc.setQueryData<FeatureRequestList>(keys.help.requests('new', 'mentee'), {
    sort: 'new',
    requests: [r('b', 2), r('a', 5)],
  });
  qc.setQueryData<FeatureRequestDetail>(keys.help.request('a', 'mentee'), {
    request: { ...r('a', 5), body: [] },
    comments: [],
    writable: true,
  });
  qc.setQueryData(keys.help.myVotes, { b: true, a: false });
});
afterEach(() => vi.unstubAllGlobals());

const votesOf = (key: string) => ({
  top: qc
    .getQueryData<FeatureRequestList>(keys.help.requests('top', 'mentee'))!
    .requests.find((x) => x.key === key)!.votes,
  new: qc
    .getQueryData<FeatureRequestList>(keys.help.requests('new', 'mentee'))!
    .requests.find((x) => x.key === key)!.votes,
  detail: qc.getQueryData<FeatureRequestDetail>(keys.help.request(key, 'mentee'))?.request.votes,
  mine: qc.getQueryData<Record<string, boolean>>(keys.help.myVotes)?.[key] === true,
});

describe('useVoteRequest', () => {
  it('counts at once in both lists, the detail and my votes; PUTs the vote', async () => {
    let release!: () => void;
    fetchMock.mockImplementation(
      () => new Promise((ok) => (release = () => ok(reply(200, { key: 'a', voted: true })))),
    );
    const { result } = renderHook(() => useVoteRequest('mentee'), { wrapper });
    act(() => result.current.mutate({ key: 'a', voted: true }));
    await waitFor(() => expect(votesOf('a')).toEqual({ top: 6, new: 6, detail: 6, mine: true }));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/help/requests/a/vote?role=mentee',
      expect.objectContaining({ method: 'PUT', credentials: 'same-origin' }),
    );
    release();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(votesOf('a')).toEqual({ top: 6, new: 6, detail: 6, mine: true });
  });

  it('once the last vote of a run settles, the counts and the vote are read again', async () => {
    const pending: (() => void)[] = [];
    fetchMock.mockImplementation(
      () => new Promise((ok) => pending.push(() => ok(reply(200, { key: 'a', voted: true })))),
    );
    qc.setQueryData(keys.help.myVote('a'), false);
    const stale = () =>
      [
        keys.help.requests('top', 'mentee'),
        keys.help.requests('new', 'mentee'),
        keys.help.request('a', 'mentee'),
        keys.help.myVote('a'),
      ].map((k) => qc.getQueryState(k)?.isInvalidated);
    const { result } = renderHook(() => useVoteRequest('mentee'), { wrapper });
    act(() => result.current.mutate({ key: 'a', voted: true }));
    act(() => result.current.mutate({ key: 'a', voted: false }));
    await waitFor(() => expect(pending).toHaveLength(1));
    pending.shift()!();
    // The second tap is still out: no read yet, or it would land over it.
    await waitFor(() => expect(pending).toHaveLength(1));
    expect(stale()).toEqual([false, false, false, false]);
    pending.shift()!();
    await waitFor(() => expect(stale()).toEqual([true, true, true, true]));
    // Only this request's own entries: another's detail isn't touched.
    expect(qc.getQueryState(keys.help.myVotes)?.isInvalidated).toBe(false);
  });

  it('a vote on another request still out doesn’t hold this one’s reconcile back', async () => {
    const pending = new Map<string, () => void>();
    fetchMock.mockImplementation((url: string) => {
      const key = url.split('/')[4]!;
      return new Promise((ok) => pending.set(key, () => ok(reply(200, { key, voted: true }))));
    });
    qc.setQueryData<FeatureRequestDetail>(keys.help.request('b', 'mentee'), {
      request: { ...r('b', 2), body: [] },
      comments: [],
      writable: true,
    });
    const invalid = (k: string) => qc.getQueryState(keys.help.request(k, 'mentee'))?.isInvalidated;
    const { result } = renderHook(() => useVoteRequest('mentee'), { wrapper });
    act(() => result.current.mutate({ key: 'a', voted: true }));
    act(() => result.current.mutate({ key: 'b', voted: true }));
    await waitFor(() => expect(pending.has('a')).toBe(true));
    pending.get('a')!();
    // A settles while B is still pending: A is read again, B isn't yet.
    await waitFor(() => expect(invalid('a')).toBe(true));
    expect(invalid('b')).toBe(false);
    await waitFor(() => expect(pending.has('b')).toBe(true));
    pending.get('b')!();
    await waitFor(() => expect(invalid('b')).toBe(true));
  });

  it('a refused vote is put back', async () => {
    fetchMock.mockImplementation(() => reply(503));
    const { result } = renderHook(() => useVoteRequest('mentee'), { wrapper });
    act(() => result.current.mutate({ key: 'b', voted: false }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(votesOf('b')).toMatchObject({ top: 2, new: 2, mine: true });
  });
});

describe('useAddComment', () => {
  it('adds the posted comment to the request and counts it in the lists', async () => {
    const posted = {
      id: 'c9',
      author: 'Ada L.',
      team: false,
      body: 'Yes',
      createdAt: null,
      parentId: null,
    };
    fetchMock.mockImplementation(() => reply(201, posted));
    const { result } = renderHook(() => useAddComment('a', 'mentee'), { wrapper });
    await act(() => result.current.mutateAsync('Yes please'));
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/help/requests/a/comments?role=mentee');
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({ body: 'Yes please' });
    const d = qc.getQueryData<FeatureRequestDetail>(keys.help.request('a', 'mentee'))!;
    expect(d.comments).toEqual([posted]);
    expect(d.request.comments).toBe(1);
    expect(
      qc.getQueryData<FeatureRequestList>(keys.help.requests('top', 'mentee'))!.requests[0]!
        .comments,
    ).toBe(1);
  });

  it('a 429 rejects with the status, for the daily-limit words', async () => {
    fetchMock.mockImplementation(() => reply(429));
    const { result } = renderHook(() => useAddComment('a', 'mentee'), { wrapper });
    await expect(result.current.mutateAsync('Yes please')).rejects.toMatchObject({ status: 429 });
  });
});

describe('useCreateRequest', () => {
  it('puts the new request on top of Newest and counts my vote', async () => {
    fetchMock.mockImplementation(() => reply(201, { ...r('c', 1), pending: false, voted: true }));
    const { result } = renderHook(() => useCreateRequest('mentee'), { wrapper });
    await act(() =>
      result.current.mutateAsync({ title: 'c', details: '', type: 'Bug', area: 'App' }),
    );
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/help/requests?role=mentee');
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({
      title: 'c',
      details: '',
      type: 'Bug',
      area: 'App',
    });
    const fresh = qc.getQueryData<FeatureRequestList>(
      keys.help.requests('new', 'mentee'),
    )!.requests;
    expect(fresh[0]).toEqual(r('c', 1));
    expect(votesOf('a').mine).toBe(false);
    expect(qc.getQueryData<Record<string, boolean>>(keys.help.myVotes)!.c).toBe(true);
  });

  it('the author’s vote didn’t land: shown with its real count, not as voted', async () => {
    fetchMock.mockImplementation(() => reply(201, { ...r('c', 0), pending: false, voted: false }));
    const { result } = renderHook(() => useCreateRequest('mentee'), { wrapper });
    await act(() =>
      result.current.mutateAsync({ title: 'c', details: '', type: 'Bug', area: 'App' }),
    );
    const fresh = qc.getQueryData<FeatureRequestList>(
      keys.help.requests('new', 'mentee'),
    )!.requests;
    expect(fresh[0]).toEqual(r('c', 0));
    expect(qc.getQueryData<Record<string, boolean>>(keys.help.myVotes)!.c).toBeUndefined();
  });

  it('waiting for the team: not shown on the board yet', async () => {
    fetchMock.mockImplementation(() => reply(201, { ...r('c', 1), pending: true, voted: true }));
    const { result } = renderHook(() => useCreateRequest('mentee'), { wrapper });
    await act(() =>
      result.current.mutateAsync({ title: 'c', details: '', type: 'Bug', area: 'App' }),
    );
    const fresh = qc.getQueryData<FeatureRequestList>(
      keys.help.requests('new', 'mentee'),
    )!.requests;
    expect(fresh.map((x) => x.key)).not.toContain('c');
  });
});

describe('reads', () => {
  const urls = () => fetchMock.mock.calls.map(([u]) => u as string);

  it('my votes: off until enabled, then one read for the list, never per request', async () => {
    qc.removeQueries({ queryKey: keys.help.myVotes });
    fetchMock.mockImplementation(() => reply(200, { keys: ['a'] }));
    const { result, rerender } = renderHook(
      ({ on }) => useMyRequestVotes(null, on ? 'mentee' : null),
      {
        wrapper,
        initialProps: { on: false },
      },
    );
    expect(fetchMock).not.toHaveBeenCalled();
    rerender({ on: true });
    await waitFor(() => expect(result.current).toEqual(new Set(['a'])));
    expect(urls()).toEqual(['/api/help/requests/votes']);
  });

  it('a request’s page also checks its own key, and the answer joins the list’s', async () => {
    qc.removeQueries({ queryKey: keys.help.myVotes });
    fetchMock.mockImplementation((url: string) =>
      reply(200, { keys: url.includes('key=') ? ['c'] : ['a'] }),
    );
    const { result } = renderHook(() => useMyRequestVotes('c', 'mentee'), { wrapper });
    await waitFor(() => expect(result.current).toEqual(new Set(['a', 'c'])));
    expect(urls().sort()).toEqual([
      '/api/help/requests/votes',
      '/api/help/requests/votes?key=c&role=mentee',
    ]);
  });

  it('similar: nothing asked under 3 letters, then the query trimmed', async () => {
    fetchMock.mockImplementation(() => reply(200, { query: 'dark', requests: [r('a', 5)] }));
    const { result, rerender } = renderHook(({ q }) => useSimilarRequests(q, 'mentee'), {
      wrapper,
      initialProps: { q: 'da' },
    });
    expect(result.current.data).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
    rerender({ q: '  dark  mode ' });
    await waitFor(() => expect(result.current.data).toEqual([r('a', 5)]));
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/help/requests/similar?q=dark+mode&role=mentee');
  });
});
