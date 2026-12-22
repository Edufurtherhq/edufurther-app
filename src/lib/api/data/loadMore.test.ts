import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { ApiError } from './errors';
import { isStaleCursor, loadMoreOf, useStaleCursorRestart } from './loadMore';

describe('loadMoreOf', () => {
  it('maps the infinite query’s next-page state, and loadMore asks for it', () => {
    const fetchNextPage = vi.fn(async () => undefined);
    const more = loadMoreOf({
      hasNextPage: true,
      isFetchingNextPage: false,
      isFetchNextPageError: true,
      error: new ApiError(500, 'x'),
      fetchNextPage,
    });
    expect(more).toMatchObject({ hasMore: true, loadingMore: false });
    expect(more.loadMoreError).toMatchObject({ kind: 'server' });
    expect(more.loadMore()).toBeUndefined();
    expect(fetchNextPage).toHaveBeenCalledOnce();
  });

  it('no failed next page, no load-more error (a first-page failure is the list’s own)', () => {
    const more = loadMoreOf({
      hasNextPage: false,
      isFetchingNextPage: true,
      isFetchNextPageError: false,
      error: new ApiError(500, 'x'),
      fetchNextPage: vi.fn(async () => undefined),
    });
    expect(more).toMatchObject({ hasMore: false, loadingMore: true, loadMoreError: null });
  });
});

describe('isStaleCursor', () => {
  it('is a next page refused with a 422, and nothing else', () => {
    const e422 = new ApiError(422, 'bad cursor');
    expect(isStaleCursor({ isFetchNextPageError: true, error: e422 })).toBe(true);
    expect(isStaleCursor({ isFetchNextPageError: false, error: e422 })).toBe(false);
    expect(isStaleCursor({ isFetchNextPageError: true, error: new ApiError(500, 'x') })).toBe(
      false,
    );
    expect(isStaleCursor({ isFetchNextPageError: true, error: new Error('x') })).toBe(false);
  });
});

describe('useStaleCursorRestart', () => {
  it('resets the list at its key, exactly, once the next page is a stale cursor', () => {
    const qc = new QueryClient();
    const reset = vi.spyOn(qc, 'resetQueries').mockResolvedValue();
    const Wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: qc }, children);
    type Q = { isFetchNextPageError: boolean; error: unknown };
    const { rerender } = renderHook<void, { q: Q }>(
      ({ q }) => useStaleCursorRestart(q, ['list', { sort: 'new' }]),
      { wrapper: Wrapper, initialProps: { q: { isFetchNextPageError: false, error: null } } },
    );
    expect(reset).not.toHaveBeenCalled();
    rerender({ q: { isFetchNextPageError: true, error: new ApiError(422, 'bad cursor') } });
    expect(reset).toHaveBeenCalledWith({ queryKey: ['list', { sort: 'new' }], exact: true });
  });

  it('tells a list that says why it restarted, only on a stale cursor', () => {
    const qc = new QueryClient();
    vi.spyOn(qc, 'resetQueries').mockResolvedValue();
    const onRestart = vi.fn();
    const Wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: qc }, children);
    type Q = { isFetchNextPageError: boolean; error: unknown };
    const { rerender } = renderHook<void, { q: Q }>(
      ({ q }) => useStaleCursorRestart(q, ['list'], onRestart),
      {
        wrapper: Wrapper,
        initialProps: { q: { isFetchNextPageError: true, error: new ApiError(500, 'x') } },
      },
    );
    expect(onRestart).not.toHaveBeenCalled();
    rerender({ q: { isFetchNextPageError: true, error: new ApiError(422, 'bad cursor') } });
    expect(onRestart).toHaveBeenCalledOnce();
  });
});
