'use client';

import { useEffect } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { personInitials, shortName } from '@/lib/utils/person';
import { ApiError, apiError, retryOnce } from './errors';
import { api } from './http';
import { keys } from './keys';
import { loadMoreOf } from './loadMore';
import type { components } from '@/lib/api/generated/schema';
import { isPreviewing } from './previewStore';
import { REVIEW_REASON_MAX } from './thankYouReview';

type WireVideo = components['schemas']['AdminThankYouVideoRead'];

/** The optional reason: trimmed, 1–1000 characters; blank sends no body at all. */
export { REVIEW_REASON_MAX };

export type ThankYouStatus = components['schemas']['ThankYouInviteStatus'];
export type ThankYouTab = 'review' | 'approved' | 'rejected' | 'waiting' | 'deleted' | 'all';

/** Tab → the one `status` it asks for; All asks for none. */
export const TAB_STATUS: Record<ThankYouTab, ThankYouStatus | null> = {
  review: 'uploaded',
  approved: 'approved',
  rejected: 'rejected',
  waiting: 'invited',
  deleted: 'withdrawn',
  all: null,
};

/** One invite as the review page draws it. Dates are ISO instants; the page formats them. */
export type ThankYouVideo = {
  id: string;
  status: ThankYouStatus;
  /** "Chiamaka O."; '' when the API has no name. */
  mentee: string;
  menteeInitials: string;
  /** The mentor's first name ("Ada"); '' when the API has none. */
  mentor: string;
  /** A clip to watch: received and not deleted. Waiting rows have none and open nothing. */
  hasClip: boolean;
  /** "0:48", or null before a clip arrives. */
  length: string | null;
  sentAt: string;
  /** The reviewer's note for the current verdict, team only. */
  reason: string | null;
};

/** Seconds as the design's "0:48" (minutes unpadded). */
export function clipLength(seconds: number | null): string | null {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return null;
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function toThankYouVideo(w: WireVideo): ThankYouVideo {
  return {
    id: w.id,
    status: w.status,
    mentee: shortName(w.mentee_first_name, w.mentee_last_name),
    menteeInitials: personInitials(w.mentee_first_name, w.mentee_last_name),
    mentor: w.mentor_first_name?.trim() ?? '',
    // The server says whether there is a clip; a deleted one never plays.
    hasClip: w.has_clip && w.status !== 'withdrawn' && w.status !== 'invited',
    length: clipLength(w.duration_seconds),
    sentAt: w.created_at,
    reason: w.review_reason?.trim() || null,
  };
}

export type ThankYouPlayback = { playbackId: string; token: string; expiresAt: string };

/**
 * PENDING BACKEND: only the single row (pendingAdminThankYou.ts, backend
 * #759) isn't in the published spec, so it goes through the client without
 * its path type. When the client is regenerated with it, `tsc` points here.
 */
type Untyped = {
  GET: (
    path: string,
    init: { params: { path: Record<string, string> }; signal?: AbortSignal },
  ) => Promise<{ data?: unknown; error?: unknown; response: Response }>;
};
const pending = api as unknown as Untyped;
const BASE = '/api/v1/admin/thank-you-videos';

const me = (adminId: string | null) => adminId ?? 'none';

/** A page of 20 (the API allows up to 50). */
export const THANK_YOU_PAGE = 20;

/**
 * GET /admin/thank-you-videos?status=: one tab, oldest invite first, 20 a
 * page with "Show more". Never cached by the server (`private, no-store`).
 */
export function useThankYouVideos(adminId: string | null, tab: ThankYouTab) {
  const status = TAB_STATUS[tab];
  const query = useInfiniteQuery({
    queryKey: keys.admin.thankYouList(me(adminId), status ?? 'all'),
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam, signal }) => {
      const { data, error, response } = await api.GET('/api/v1/admin/thank-you-videos', {
        params: {
          query: {
            limit: THANK_YOU_PAGE,
            ...(status ? { status } : {}),
            ...(pageParam ? { cursor: pageParam } : {}),
          },
        },
        signal,
      });
      if (!response.ok || !data) throw apiError(response.status, error, response);
      return { rows: data.data.map(toThankYouVideo), next: data.next_cursor ?? null };
    },
    getNextPageParam: (last) => last.next,
    enabled: adminId !== null,
    retry: retryOnce,
  });
  // A cursor the server no longer takes (422: stale, or not one it issued)
  // can't be retried: the tab starts again from page 1, as preview.ts does.
  const qc = useQueryClient();
  const staleCursor =
    query.isFetchNextPageError && query.error instanceof ApiError && query.error.status === 422;
  const key = keys.admin.thankYouList(me(adminId), status ?? 'all');
  useEffect(() => {
    if (staleCursor) void qc.resetQueries({ queryKey: key, exact: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key is rebuilt each render
  }, [staleCursor, qc]);
  return {
    query,
    rows: query.data?.pages.flatMap((p) => p.rows),
    more: loadMoreOf(query),
  };
}

/** A minute before the token stops playing, a fresh one is asked for. */
const EARLY_MS = 60_000;
const untilRefresh = (expiresAt: string) =>
  Math.max(new Date(expiresAt).getTime() - Date.now() - EARLY_MS, 5_000);

/**
 * GET …/{id}/playback: a signed Mux token, good for 10 minutes, asked for
 * again a minute before it ends. The token is a credential: it lives only in
 * this tab's memory (the query cache is never persisted), is dropped as soon
 * as the dialog closes (`gcTime` 0), and is never logged or tracked.
 */
export function useThankYouPlayback(adminId: string | null, id: string | null) {
  return useQuery({
    queryKey: keys.admin.thankYouPlayback(me(adminId), id ?? ''),
    queryFn: async ({ signal }): Promise<ThankYouPlayback> => {
      const { data, error, response } = await api.GET(
        '/api/v1/admin/thank-you-videos/{invite_id}/playback',
        { params: { path: { invite_id: id! } }, signal },
      );
      if (!response.ok || !data) throw apiError(response.status, error, response);
      return { playbackId: data.playback_id, token: data.token, expiresAt: data.expires_at };
    },
    enabled: adminId !== null && !!id,
    retry: retryOnce,
    gcTime: 0,
    staleTime: (q) => (q.state.data ? untilRefresh(q.state.data.expiresAt) : 0),
    refetchInterval: (q) => (q.state.data ? untilRefresh(q.state.data.expiresAt) : false),
    refetchOnWindowFocus: false,
  });
}

/**
 * One video, for a deep link (the review team's emails link to
 * /admin/thank-you-videos/{id}). Opened from the list, the screen uses the
 * row it already has and this stays off.
 */
export function useThankYouVideo(adminId: string | null, id: string | null) {
  return useQuery({
    queryKey: keys.admin.thankYouVideo(me(adminId), id ?? ''),
    queryFn: async ({ signal }): Promise<ThankYouVideo> => {
      const { data, error, response } = await pending.GET(`${BASE}/{invite_id}`, {
        params: { path: { invite_id: id! } },
        signal,
      });
      if (!response.ok || !data) throw apiError(response.status, error, response);
      return toThankYouVideo(data as WireVideo);
    },
    enabled: adminId !== null && !!id,
    retry: retryOnce,
  });
}

/** 404 on the one row: an unknown id, or the mentee's account was deleted. */
export const isVideoGone = (e: unknown) => e instanceof ApiError && e.status === 404;

/** 409 `/problems/video-not-reviewable`: someone else got there first (or it was deleted). */
export const isNotReviewable = (e: unknown) =>
  e instanceof ApiError && e.status === 409 && !!e.type?.endsWith('/problems/video-not-reviewable');

/** 502 on withdraw: the video host didn't delete the clip; nothing changed. */
export const isHostFailed = (e: unknown) => e instanceof ApiError && e.status === 502;

async function post(id: string, action: 'approve' | 'reject' | 'withdraw', reason?: string) {
  // Preview as user: the admin pages aren't reachable, but a write must
  // never leave the browser in a preview either way.
  if (isPreviewing()) throw new ApiError(403, undefined, '/problems/read-only-view-as');
  const note = reason?.trim();
  const params = { path: { invite_id: id } };
  const res =
    action === 'withdraw'
      ? await api.POST('/api/v1/admin/thank-you-videos/{invite_id}/withdraw', { params })
      : await api.POST(`/api/v1/admin/thank-you-videos/{invite_id}/${action}`, {
          params,
          // No reason, no body at all (the body is optional).
          ...(note ? { body: { reason: note.slice(0, REVIEW_REASON_MAX) } } : {}),
        });
  if (!res.response.ok || !res.data) throw apiError(res.response.status, res.error, res.response);
  return toThankYouVideo(res.data);
}

/**
 * Approve, reject or delete (withdraw) one video. Every tab refetches once it
 * settles, failed or not, so the row moves tabs, and a 409 (reviewed by
 * someone else) leaves the list up to date.
 */
export function useThankYouAction(adminId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      action,
      reason,
    }: {
      id: string;
      action: 'approve' | 'reject' | 'withdraw';
      reason?: string;
    }) => post(id, action, action === 'withdraw' ? undefined : reason),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.admin.thankYouLists(me(adminId)) }),
  });
}
