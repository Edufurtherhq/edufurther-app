'use client';

import { useQuery } from '@tanstack/react-query';
import type { Remote } from '@/types/mentor';
import type {
  FeatureRequestDetail,
  FeatureRequestList,
  FeatureRequestSort,
  HelpArticle,
  HelpIndex,
  HelpRole,
  HelpSearch,
  WhatsNew,
} from '@/types/help';
import { ApiError, normaliseError, retryOnce } from './errors';
import { HELP_SEARCH_MIN } from '@/lib/config/help';
import { keys } from './keys';

/**
 * Help, Feature requests and What's new: this app's own /api/help routes
 * (ProductLift behind them, server-side). Pages call these hooks; no
 * component reaches the routes or the vendor module.
 */

/** The server caches ProductLift for minutes; refetching sooner shows nothing new. */
export const STALE_MS = 60 * 1000;

/**
 * A 503 with Retry-After is ProductLift's rate limit: asking again at once
 * would spend another of the portal's requests, so only other failures get
 * the one extra try.
 */
const retry = (count: number, error: unknown) =>
  !(error instanceof ApiError && error.retryAfter !== undefined) && retryOnce(count, error);

/** A same-origin call to our /api/help routes; a failure throws ApiError (status, Retry-After). */
export async function getJson<T>(
  url: string,
  signal?: AbortSignal,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(url, { credentials: 'same-origin', signal, ...init });
  if (!res.ok) {
    // Release the unread error body: left unread, the browser holds the
    // request open (and its connection) until the response is collected.
    void res.body?.cancel().catch(() => {});
    const after = Number(res.headers.get('retry-after'));
    throw new ApiError(
      res.status,
      undefined,
      undefined,
      Number.isFinite(after) && after > 0 ? after : undefined,
    );
  }
  return (await res.json()) as T;
}

function useHelpQuery<T>(queryKey: readonly unknown[], url: string, enabled: boolean): Remote<T> {
  const query = useQuery({
    queryKey,
    enabled,
    queryFn: ({ signal }) => getJson<T>(url, signal),
    staleTime: STALE_MS,
    retry,
  });
  return {
    data: query.data ?? null,
    isLoading: enabled && query.isPending,
    error: query.error ? normaliseError(query.error) : null,
    retry: () => void query.refetch(),
  };
}

const qs = (params: Record<string, string>) => new URLSearchParams(params).toString();

/** The help centre for a role: its sections, each with its articles. Null role: wait. */
export function useHelpIndex(role: HelpRole | null): Remote<HelpIndex> {
  return useHelpQuery(
    keys.help.index(role ?? ''),
    `/api/help/sections?${qs({ role: role ?? '' })}`,
    role !== null,
  );
}

/** One article (404 → `notFound`: not there, or not for this role). */
export function useHelpArticle(key: string, role: HelpRole | null): Remote<HelpArticle> {
  return useHelpQuery(
    keys.help.article(key, role ?? ''),
    `/api/help/articles/${encodeURIComponent(key)}?${qs({ role: role ?? '' })}`,
    role !== null && key !== '',
  );
}

/**
 * Help search. Pass the query debounced by at least 300 ms: every new term
 * is a ProductLift request, and the portal allows 60 a minute for everyone.
 * Under two characters nothing is asked. The result count
 * (`results.length`) is what analytics records.
 */
export function useHelpSearch(q: string, role: HelpRole | null): Remote<HelpSearch> {
  const query = q.trim().replace(/\s+/g, ' ');
  return useHelpQuery(
    keys.help.search(query, role ?? ''),
    `/api/help/search?${qs({ q: query, role: role ?? '' })}`,
    role !== null && query.length >= HELP_SEARCH_MIN,
  );
}

/**
 * The role's feature requests, most votes first (`top`) or newest first
 * (`new`). Null role: wait.
 */
export function useFeatureRequests(
  sort: FeatureRequestSort,
  role: HelpRole | null,
): Remote<FeatureRequestList> {
  return useHelpQuery(
    keys.help.requests(sort, role ?? ''),
    `/api/help/requests?${qs({ sort, role: role ?? '' })}`,
    role !== null,
  );
}

/** One feature request with its comments (404 → `notFound`: not there, or not this role's). */
export function useFeatureRequest(
  key: string,
  role: HelpRole | null,
): Remote<FeatureRequestDetail> {
  return useHelpQuery(
    keys.help.request(key, role ?? ''),
    `/api/help/requests/${encodeURIComponent(key)}?${qs({ role: role ?? '' })}`,
    role !== null && key !== '',
  );
}

/** What's new for a role: latest updates and the "Coming next" lanes. Null role: wait. */
export function useWhatsNew(role: HelpRole | null): Remote<WhatsNew> {
  return useHelpQuery(
    keys.help.whatsNew(role ?? ''),
    `/api/help/whats-new?${qs({ role: role ?? '' })}`,
    role !== null,
  );
}
