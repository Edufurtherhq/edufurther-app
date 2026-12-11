'use client';

import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { Remote } from '@/types/mentor';
import type {
  FeatureRequest,
  FeatureRequestComment,
  FeatureRequestDetail,
  FeatureRequestList,
  FeatureRequestSimilar,
  FeatureRequestVote,
  FeatureRequestVotes,
} from '@/types/help';
import { normaliseError } from './errors';
import { getJson, STALE_MS } from './help';
import { keys } from './keys';

/**
 * Feature requests, the member's side: their votes, similar requests while a
 * title is typed, and the writes (vote, comment, new request) through this
 * app's /api/help routes. Pages call these; no component reaches a route.
 */

/** Similar requests are asked for from 3 letters (the route's SIMILAR_MIN). */
export const SIMILAR_MIN = 3;

/** What a member may type (the routes cut and refuse past these). */
export const REQUEST_TITLE_MIN = 2;
export const REQUEST_TITLE_MAX = 180;
export const REQUEST_DETAILS_MAX = 2000;
export const COMMENT_MIN = 3;
export const COMMENT_MAX = 2000;

/** A write to our /api/help routes, as JSON. */
function send<T>(url: string, method: 'POST' | 'PUT' | 'DELETE', json?: unknown): Promise<T> {
  return getJson<T>(url, undefined, {
    method,
    ...(json === undefined
      ? {}
      : { body: JSON.stringify(json), headers: { 'Content-Type': 'application/json' } }),
  });
}

/** This member's votes: request key → voted. */
export type VoteMap = Readonly<Record<string, boolean>>;

const NO_VOTES: VoteMap = {};

const toMap = (voted: string[]): VoteMap => Object.fromEntries(voted.map((k) => [k, true]));

/**
 * The requests this member voted for. The list's answer is our own record of
 * their votes, one call that costs ProductLift nothing. On a request's page
 * (`check`) that one request is also checked against its voter list, so a
 * vote the record missed (cast on the portal) shows there. Their own votes
 * update both at once (useVoteRequest). Off until the member is known; a
 * failed read shows no votes, never an error.
 */
export function useMyRequestVotes(check: string | null, enabled: boolean): ReadonlySet<string> {
  const qc = useQueryClient();
  const { data = NO_VOTES } = useQuery({
    queryKey: keys.help.myVotes,
    queryFn: async ({ signal }) => {
      const { keys: voted } = await getJson<FeatureRequestVotes>(
        '/api/help/requests/votes',
        signal,
      );
      // A page's check (or a vote since) is newer than the record: it wins.
      const checked = qc
        .getQueriesData<boolean>({ queryKey: keys.help.myVotes })
        .filter(([k, v]) => k.length === keys.help.myVote('').length && typeof v === 'boolean');
      return { ...toMap(voted), ...Object.fromEntries(checked.map(([k, v]) => [k.at(-1), v])) };
    },
    staleTime: STALE_MS,
    enabled,
  });
  const { data: checked } = useQuery({
    queryKey: keys.help.myVote(check ?? ''),
    queryFn: async ({ signal }) => {
      const q = new URLSearchParams({ key: check! }).toString();
      const voted = (
        await getJson<FeatureRequestVotes>(`/api/help/requests/votes?${q}`, signal)
      ).keys.includes(check!);
      qc.setQueryData<VoteMap>(keys.help.myVotes, (m = NO_VOTES) => ({ ...m, [check!]: voted }));
      return voted;
    },
    staleTime: STALE_MS,
    enabled: enabled && check !== null,
  });
  return useMemo(() => {
    // The page's own check, even if the list's read landed after it.
    const all = check !== null && checked !== undefined ? { ...data, [check]: checked } : data;
    return new Set(Object.keys(all).filter((k) => all[k]));
  }, [data, check, checked]);
}

/** Requests like a title being typed. Pass it debounced: under 3 letters nothing is asked. */
export function useSimilarRequests(title: string): Remote<FeatureRequest[]> {
  const q = title.trim().replace(/\s+/g, ' ');
  const enabled = q.length >= SIMILAR_MIN;
  const query = useQuery({
    queryKey: keys.help.similar(q),
    enabled,
    queryFn: ({ signal }) =>
      getJson<FeatureRequestSimilar>(
        `/api/help/requests/similar?${new URLSearchParams({ q }).toString()}`,
        signal,
      ),
    select: (d) => d.requests,
    staleTime: STALE_MS,
    // A hint while typing: a failure shows nothing, and isn't worth a retry.
    retry: false,
  });
  return {
    data: enabled ? (query.data ?? null) : [],
    isLoading: enabled && query.isPending,
    error: query.error ? normaliseError(query.error) : null,
    retry: () => void query.refetch(),
  };
}

/** Moves one request's vote count by `by` in every cached list and its detail. */
function bumpVotes(qc: QueryClient, key: string, by: number) {
  const bump = (r: FeatureRequest) =>
    r.key === key ? { ...r, votes: Math.max(0, r.votes + by) } : r;
  qc.setQueriesData<FeatureRequestList>({ queryKey: keys.help.requestLists }, (l) =>
    l ? { ...l, requests: l.requests.map(bump) } : l,
  );
  qc.setQueryData<FeatureRequestDetail>(keys.help.request(key), (d) =>
    d ? { ...d, request: { ...d.request, ...bump(d.request) } } : d,
  );
  qc.setQueriesData<FeatureRequestSimilar>({ queryKey: keys.help.similarAll }, (s) =>
    s ? { ...s, requests: s.requests.map(bump) } : s,
  );
}

function setVoted(qc: QueryClient, key: string, voted: boolean) {
  qc.setQueryData<VoteMap>(keys.help.myVotes, (m = NO_VOTES) => ({ ...m, [key]: voted }));
  qc.setQueryData<boolean>(keys.help.myVote(key), voted);
}

const VOTE_MUTATION = ['help', 'vote'] as const;

/**
 * Vote or take a vote back, at once on screen (count and button), put back
 * if the server refuses. One request's votes go one at a time, so a quick
 * double tap lands in order. Once the last vote in a run settles, the counts
 * and the vote are read again: an idempotent re-vote (already voted on
 * another tab) mustn't leave the optimistic +1 standing.
 */
export function useVoteRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: VOTE_MUTATION,
    mutationFn: ({ key, voted }: { key: string; voted: boolean }) =>
      send<FeatureRequestVote>(
        `/api/help/requests/${encodeURIComponent(key)}/vote`,
        voted ? 'PUT' : 'DELETE',
      ),
    scope: { id: 'help-vote' },
    onMutate: async ({ key, voted }) => {
      // A read in flight would land over the change.
      await Promise.all(
        [keys.help.requestLists, keys.help.request(key), keys.help.myVotes].map((queryKey) =>
          qc.cancelQueries({ queryKey }),
        ),
      );
      setVoted(qc, key, voted);
      bumpVotes(qc, key, voted ? 1 : -1);
    },
    onError: (_e, { key, voted }) => {
      setVoted(qc, key, !voted);
      bumpVotes(qc, key, voted ? -1 : 1);
    },
    onSettled: (_d, _e, { key }) => {
      // Still voting on this request (a quick run of taps): its last vote reconciles,
      // so no read lands mid-run. Votes on other requests don't hold this one back.
      const sameRequest = qc.isMutating({
        mutationKey: VOTE_MUTATION,
        predicate: (m) => (m.state.variables as { key?: string } | undefined)?.key === key,
      });
      if (sameRequest > 1) return;
      for (const queryKey of [
        keys.help.requestLists,
        keys.help.request(key),
        keys.help.myVote(key),
      ])
        void qc.invalidateQueries({ queryKey, exact: queryKey !== keys.help.requestLists });
    },
  });
}

/** A comment on a request: added to its detail once the server has it. */
export function useAddComment(key: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      send<FeatureRequestComment>(
        `/api/help/requests/${encodeURIComponent(key)}/comments`,
        'POST',
        { body },
      ),
    onSuccess: (comment) => {
      qc.setQueryData<FeatureRequestDetail>(keys.help.request(key), (d) =>
        d
          ? {
              ...d,
              request: { ...d.request, comments: d.request.comments + 1 },
              comments: [...d.comments, comment],
            }
          : d,
      );
      qc.setQueriesData<FeatureRequestList>({ queryKey: keys.help.requestLists }, (l) =>
        l
          ? {
              ...l,
              requests: l.requests.map((r) =>
                r.key === key ? { ...r, comments: r.comments + 1 } : r,
              ),
            }
          : l,
      );
    },
  });
}

/** `voted`: the author's own vote landed (it can fail after the request is made). */
export type CreatedRequest = FeatureRequest & { pending: boolean; voted: boolean };

/**
 * A new request, with the member's vote. Shown on top of Newest at once
 * (unless the team checks it first), then the lists are read again.
 */
export function useCreateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { title: string; details: string }) =>
      send<CreatedRequest>('/api/help/requests', 'POST', input),
    onSuccess: (made) => {
      if (made.pending || !made.key)
        return void qc.invalidateQueries({ queryKey: keys.help.requestLists });
      const { pending: _p, voted, ...request } = made;
      if (voted) setVoted(qc, made.key, true);
      qc.setQueryData<FeatureRequestList>(keys.help.requests('new'), (l) =>
        l ? { ...l, requests: [request, ...l.requests.filter((r) => r.key !== made.key)] } : l,
      );
      void qc.invalidateQueries({ queryKey: keys.help.requestLists, refetchType: 'inactive' });
    },
  });
}
