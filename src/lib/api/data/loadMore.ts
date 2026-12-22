'use client';

import { useEffect } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import type { LoadMoreState } from '@/types/mentor';
import { ApiError, normaliseError } from './errors';

/**
 * The "show more" half of an infinite list: only offered when a cursor came
 * back. Shared by every cursor-paged list (Explore, reviews, History, admin
 * credits, the preview picker). A stale cursor is `useStaleCursorRestart`'s.
 */
export function loadMoreOf(query: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  error: unknown;
  fetchNextPage: () => Promise<unknown>;
}): LoadMoreState {
  return {
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMoreError: query.isFetchNextPageError ? normaliseError(query.error) : null,
    loadMore: () => void query.fetchNextPage(),
  };
}

/**
 * A next page refused for its cursor (422: stale, or not one the server
 * issued; the contract's "bad cursor"). It can't be retried: the list starts
 * again from page 1.
 */
export const isStaleCursor = (q: { isFetchNextPageError: boolean; error: unknown }) =>
  q.isFetchNextPageError && q.error instanceof ApiError && q.error.status === 422;

/**
 * Starts the list at `key` again from page 1 once a next page comes back a
 * stale cursor. `onRestart` (stable): a list that says why it restarted.
 */
export function useStaleCursorRestart(
  query: { isFetchNextPageError: boolean; error: unknown },
  key: QueryKey,
  onRestart?: () => void,
) {
  const qc = useQueryClient();
  const stale = isStaleCursor(query);
  // The key is rebuilt each render: compare it by value.
  const id = JSON.stringify(key);
  useEffect(() => {
    if (!stale) return;
    onRestart?.();
    void qc.resetQueries({ queryKey: JSON.parse(id) as QueryKey, exact: true });
  }, [stale, qc, id, onRestart]);
}
