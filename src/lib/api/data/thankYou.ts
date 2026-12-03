'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { THANK_YOU_CONSENT_VERSION } from '@/lib/copy/thankYou';
import { putVideo, VideoUploadError } from '@/lib/vendor/mux/directUpload';
import { ApiError, apiError, retryAfterMinutes, retryOnce } from './errors';
import { api } from './http';
import { keys } from './keys';
import type { components } from '@/lib/api/generated/schema';

/**
 * The thank-you video upload (decision 372): a mentee opens the link from the
 * email, reads who to thank, and sends a short video straight to the video
 * host. No sign-in: the token in the link is the credential, so it is never
 * logged, stored, rendered or sent to analytics; nor is the upload URL.
 */

type WireThankYouInvite = components['schemas']['ThankYouInviteRead'];
export type ThankYouStatus = components['schemas']['ThankYouInviteStatus'];
/** Why the host refused the last clip (it was deleted; the invite stays `invited`). */
export type ThankYouRefusal = 'tooLong' | 'failed';

export type ThankYouInvite = {
  menteeFirstName: string | null;
  mentorFirstName: string | null;
  status: ThankYouStatus;
  /** The server's limit in seconds (90); the copy says 60. */
  maxSeconds: number;
  /** For "Book another session with …"; null until the backend sends it. */
  mentorSlug: string | null;
  /** YYYY-MM-DD; null until the backend sends it. */
  sendBy: string | null;
  /** The last clip was refused; null again once a new upload starts. */
  refusal: ThankYouRefusal | null;
};

const blankToNull = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);

export function toThankYouInvite(w: WireThankYouInvite): ThankYouInvite {
  return {
    menteeFirstName: blankToNull(w.mentee_first_name),
    mentorFirstName: blankToNull(w.mentor_first_name),
    status: w.status,
    maxSeconds: w.max_seconds,
    mentorSlug: blankToNull(w.mentor_slug),
    sendBy: blankToNull(w.send_by),
    refusal: toRefusal(w.upload_refusal),
  };
}

/** A reason this build doesn't know still means the clip was refused: worded as `failed`. */
function toRefusal(r: WireThankYouInvite['upload_refusal']): ThankYouRefusal | null {
  if (!r) return null;
  return r === 'too_long' ? 'tooLong' : 'failed';
}

/** What went wrong, as the page words it. Never the server's or the host's text. */
export type ThankYouProblem =
  /** Every 404: an admin withdrew the link, it expired, or the account was deleted. One page for all. */
  | { kind: 'expired' }
  /** 409 `/problems/video-already-received`. */
  | { kind: 'alreadyReceived' }
  /** 429: wait `minutes` (from Retry-After; null: not said). */
  | { kind: 'rateLimited'; minutes: number | null }
  /** 502: the video host didn't answer the backend. Worth another go. */
  | { kind: 'hostFailed' }
  /** 503 `/problems/video-upload-unavailable`: off for now. */
  | { kind: 'unavailable' }
  | { kind: 'offline' }
  /** The person pressed Cancel upload. */
  | { kind: 'cancelled' }
  /** Anything else, the PUT to the host included. Worth another go. */
  | { kind: 'failed' };

const offlineNow = () => typeof navigator !== 'undefined' && navigator.onLine === false;

export function thankYouProblem(e: unknown): ThankYouProblem {
  if (e instanceof VideoUploadError) {
    if (e.reason === 'aborted') return { kind: 'cancelled' };
    return offlineNow() ? { kind: 'offline' } : { kind: 'failed' };
  }
  if (e instanceof ApiError) {
    const s = e.status;
    if (s === 404) return { kind: 'expired' };
    if (s === 409 && e.type?.endsWith('/problems/video-already-received'))
      return { kind: 'alreadyReceived' };
    if (s === 429) return { kind: 'rateLimited', minutes: retryAfterMinutes(e.retryAfter) };
    if (s === 502) return { kind: 'hostFailed' };
    if (s === 503) return { kind: 'unavailable' };
    return { kind: 'failed' };
  }
  if ((e as { name?: unknown } | null)?.name === 'AbortError') return { kind: 'cancelled' };
  if (offlineNow() || e instanceof TypeError) return { kind: 'offline' };
  return { kind: 'failed' };
}

/** How often the page asks whether the host has the video yet. */
export const THANK_YOU_POLL_MS = 3000;

export type ThankYouRemote = {
  data: ThankYouInvite | null;
  isLoading: boolean;
  problem: ThankYouProblem | null;
  /** Asking again (Try again pressed, or a poll in flight). */
  retrying: boolean;
  retry: () => void;
};

/**
 * The invite behind a link. `poll`: ask again every 3 s while it is still
 * `invited` (after an upload, until the host's asset-ready webhook moves it);
 * it stops by itself on an error, any other status or a refused clip
 * (`refusal`), and the page decides when to give up. The answer is kept in
 * memory for this tab only and dropped a minute after the page goes.
 */
export function useThankYouInvite(
  token: string | null,
  { poll = false }: { poll?: boolean } = {},
): ThankYouRemote {
  const enabled = !!token;
  const query = useQuery({
    queryKey: keys.thankYou.invite(token ?? ''),
    enabled,
    gcTime: 60_000,
    refetchInterval: (q: { state: { status: string; data?: ThankYouInvite } }) =>
      poll &&
      q.state.status !== 'error' &&
      q.state.data?.status === 'invited' &&
      !q.state.data.refusal
        ? THANK_YOU_POLL_MS
        : false,
    // A phone that switched to the camera app or the mail app keeps asking.
    refetchIntervalInBackground: poll,
    refetchOnWindowFocus: false,
    networkMode: 'always',
    retry: retryOnce,
    queryFn: async ({ signal }): Promise<ThankYouInvite> => {
      const { data, error, response } = await api.GET('/api/v1/thank-you-videos/invites/{token}', {
        params: { path: { token: token! } },
        signal,
      });
      if (!data) throw apiError(response.status, error, response);
      return toThankYouInvite(data);
    },
  });
  return {
    data: query.data ?? null,
    isLoading: enabled && query.isPending,
    problem: query.error ? thankYouProblem(query.error) : null,
    retrying: query.isFetching,
    retry: () => void query.refetch(),
  };
}

export type SendVideo = {
  file: File;
  /** Whole percents as the bytes leave. */
  onProgress: (pct: number) => void;
  /** Cancel upload. */
  signal: AbortSignal;
};

/**
 * Send the video: ask for an upload URL with the consent (POST …/upload),
 * then PUT the file to the host. The URL lives only inside this call. Rejects
 * with what `thankYouProblem` reads. Settled with a success, the invite is
 * asked again at once, so the page's polling starts from a fresh answer; the
 * server cleared any earlier refusal when this upload started, so the cache
 * drops it first (a failed re-read must not show the old refusal as new).
 */
export async function sendThankYouVideo(
  token: string,
  { file, onProgress, signal }: SendVideo,
): Promise<void> {
  const { data, error, response } = await api.POST(
    '/api/v1/thank-you-videos/invites/{token}/upload',
    {
      params: { path: { token } },
      body: { consent: true, consent_version: THANK_YOU_CONSENT_VERSION },
      signal,
    },
  );
  if (!data) throw apiError(response.status, error, response);
  await putVideo(data.upload_url, file, onProgress, signal);
}

export function useSendThankYouVideo(token: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: SendVideo) => sendThankYouVideo(token, v),
    retry: false,
    networkMode: 'always',
    onSuccess: () => {
      const key = keys.thankYou.invite(token);
      qc.setQueryData<ThankYouInvite>(key, (d) => (d ? { ...d, refusal: null } : d));
      return qc.invalidateQueries({ queryKey: key });
    },
  });
}
