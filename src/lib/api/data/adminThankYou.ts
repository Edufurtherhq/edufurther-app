'use client';

import { useEffect, useRef } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { personInitials, shortName } from '@/lib/utils/person';
import { within } from '@/lib/utils/within';
import { ApiError, apiError, retryOnce } from './errors';
import { api } from './http';
import { keys } from './keys';
import { loadMoreOf } from './loadMore';
import type { components } from '@/lib/api/generated/schema';
import type {
  RemindSkipReason,
  WireAdminThankYouVideo as WireVideo,
  WireRemindBody,
  WireRemindResult,
} from './pendingAdminThankYou';
import { isPreviewing } from './previewStore';
import { REVIEW_REASON_MAX } from './thankYouReview';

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
  /** "Chiamaka", for the reminder's confirm and email preview; '' when the API has none. */
  menteeFirst: string;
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
  /** The last reminder, manual or automatic (ISO instant); null before any. */
  lastRemindedAt: string | null;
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
    menteeFirst: w.mentee_first_name?.trim() ?? '',
    menteeInitials: personInitials(w.mentee_first_name, w.mentee_last_name),
    mentor: w.mentor_first_name?.trim() ?? '',
    // The server says whether there is a clip; a deleted one never plays.
    hasClip: w.has_clip && w.status !== 'withdrawn' && w.status !== 'invited',
    length: clipLength(w.duration_seconds),
    sentAt: w.created_at,
    reason: w.review_reason?.trim() || null,
    lastRemindedAt: w.last_reminded_at ?? null,
  };
}

export type ThankYouPlayback = { playbackId: string; token: string; expiresAt: string };

/**
 * PENDING BACKEND: the single row and the reminders (pendingAdminThankYou.ts,
 * backend #759) aren't in the published spec, so they go through the client
 * without their path types. When the client is regenerated, `tsc` points here.
 */
type Reply = Promise<{ data?: unknown; error?: unknown; response: Response }>;
type Untyped = {
  GET: (
    path: string,
    init: { params: { path: Record<string, string> }; signal?: AbortSignal },
  ) => Reply;
  POST: (path: string, init: { body: WireRemindBody }) => Reply;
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

export type { RemindSkipReason };
export type RemindResult = { sent: string[]; skipped: { id: string; reason: RemindSkipReason }[] };

/**
 * The server sends each reminder before it answers (about 1 to 1.5 s an
 * invite). Past this a batch's outcome is unknown (the request isn't called
 * back): the list's `last_reminded_at` is the truth, and the server stamps each
 * invite before sending, so a retry can't send twice.
 */
export const REMIND_TIMEOUT_MS = 90_000;
/** Invites per request, so one stays well inside the timeout. Sent one batch after another. */
export const REMIND_BATCH = 25;
/** After an unknown outcome the lists refetch now and once more this much later. */
export const REMIND_CATCH_UP_MS = 60_000;

/** 503 `/problems/reminders-unavailable`: switched off, or the campaign isn't set up. */
export const isRemindersOff = (e: unknown) =>
  e instanceof ApiError &&
  e.status === 503 &&
  !!e.type?.endsWith('/problems/reminders-unavailable');

/** No answer within REMIND_TIMEOUT_MS. */
export class RemindTimeout extends Error {}

/** A later batch failed: `done` is what the earlier batches answered. No later batch was sent. */
export class RemindStopped extends Error {
  constructor(
    readonly done: RemindResult,
    readonly cause: unknown,
  ) {
    super('Reminders stopped part way');
  }
}

/**
 * How a send failed. off: reminders are switched off. failed: refused (4xx or
 * 500), nothing changed. unknown: anything else (a timeout, a gateway, the
 * network, a batch after others went out); some may have gone out.
 */
export function remindFailure(e: unknown): 'off' | 'failed' | 'unknown' {
  if (isRemindersOff(e)) return 'off';
  if (e instanceof ApiError && e.status >= 400 && e.status <= 500) return 'failed';
  return 'unknown';
}

async function remindBatch(ids: string[]): Promise<RemindResult> {
  const reply = await within(
    REMIND_TIMEOUT_MS,
    pending.POST(`${BASE}/remind`, { body: { invite_ids: ids } }),
  );
  if (!reply) throw new RemindTimeout();
  const { data, error, response } = reply;
  if (!response.ok || !data) throw apiError(response.status, error, response);
  const out = data as Partial<WireRemindResult>;
  return {
    sent: out.sent ?? [],
    skipped: (out.skipped ?? []).map((s) => ({ id: s.invite_id, reason: s.reason })),
  };
}

type Progress = (done: number, total: number) => void;

async function remind(ids: string[], progress?: Progress): Promise<RemindResult> {
  // Preview as user: the admin calls skip the preview middleware, so this
  // write refuses itself, before any request, as the review's do.
  if (isPreviewing()) throw new ApiError(403, undefined, '/problems/read-only-view-as');
  const done: RemindResult = { sent: [], skipped: [] };
  for (let at = 0; at < ids.length; at += REMIND_BATCH) {
    progress?.(at, ids.length);
    try {
      const out = await remindBatch(ids.slice(at, at + REMIND_BATCH));
      done.sent.push(...out.sent);
      done.skipped.push(...out.skipped);
    } catch (e) {
      // The first batch failing is that failure; a later one leaves earlier sends behind.
      throw at === 0 ? e : new RemindStopped(done, e);
    }
  }
  progress?.(ids.length, ids.length);
  return done;
}

/**
 * POST /admin/thank-you-videos/remind for one or more waiting invites, 25 a
 * request. Every tab refetches once it settles, so each row's "Reminded" date
 * is the server's; after an unknown outcome, once more a minute later.
 */
export function useThankYouRemind(adminId: string | null, onProgress?: Progress) {
  const qc = useQueryClient();
  const progress = useRef(onProgress);
  useEffect(() => {
    progress.current = onProgress;
  });
  const later = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(later.current), []);
  const lists = keys.admin.thankYouLists(me(adminId));
  return useMutation({
    mutationFn: (ids: string[]) => remind(ids, (d, t) => progress.current?.(d, t)),
    onError: (e) => {
      if (remindFailure(e) !== 'unknown') return;
      clearTimeout(later.current);
      later.current = setTimeout(
        () => void qc.invalidateQueries({ queryKey: lists }),
        REMIND_CATCH_UP_MS,
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: lists }),
  });
}
