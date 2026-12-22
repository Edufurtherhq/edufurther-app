import type { components } from '@/lib/api/generated/schema';
import type { CallOutcome, CallReason } from '@/types/sessionCall';
import { api } from './http';
import { isPreviewing } from './previewStore';

/**
 * The call page's two calls (Join fix Part 2, ADR 0016; backend #868).
 * Neither counts a press toward entry trouble, so the call page never sends
 * /join or /door.
 *
 * The meeting token lives only in the value `requestCallToken` resolves to,
 * which the page hands straight to Daily's join: never a URL, a query key,
 * storage, the DOM, analytics, Sentry or a log.
 */

/** Why there is no token: each refusal the page words differently. */
export type CallTokenProblem =
  /** 403/404/422: not a session of theirs; the page's not-found. */
  | 'not_found'
  /** 409 room-not-open: too early, or no room yet. */
  | 'room_not_open'
  /** 409 join-window-closed: a first arrival after the window. */
  | 'join_window_closed'
  /** 409 not-daily: the session isn't on EduFurther video (any more). */
  | 'not_daily'
  /** Anything else: the network, a 5xx, a refused sign-in. */
  | 'failed';

export type CallTokenResult =
  { ok: true; roomUrl: string; token: string } | { ok: false; problem: CallTokenProblem };

type Schemas = components['schemas'];
/** Both ways equal, or `never`: the page's closed lists must be the spec's. */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const sameOutcomes: Same<CallOutcome, Schemas['CallOutcome']> = true;
const sameReasons: Same<CallReason, Schemas['CallProblem']> = true;
void sameOutcomes;
void sameReasons;

const CONFLICTS: [string, CallTokenProblem][] = [
  ['/problems/room-not-open', 'room_not_open'],
  ['/problems/join-window-closed', 'join_window_closed'],
  ['/problems/not-daily', 'not_daily'],
];

function problemOf(status: number, body: unknown): CallTokenProblem {
  if (status === 403 || status === 404 || status === 422) return 'not_found';
  if (status === 409) {
    const type = (body as { type?: unknown } | null)?.type;
    const hit = typeof type === 'string' && CONFLICTS.find(([s]) => type.endsWith(s));
    if (hit) return hit[1];
  }
  return 'failed';
}

/** A fresh room and token for this person, each time it is asked (Try again, Rejoin). */
export async function requestCallToken(
  sessionId: string,
  signal?: AbortSignal,
): Promise<CallTokenResult> {
  try {
    const { data, error, response } = await api.POST('/api/v1/sessions/{session_id}/call-token', {
      params: { path: { session_id: sessionId } },
      signal,
    });
    if (!response.ok || !data) return { ok: false, problem: problemOf(response.status, error) };
    if (typeof data.room_url !== 'string' || typeof data.meeting_token !== 'string')
      return { ok: false, problem: 'failed' };
    return { ok: true, roomUrl: data.room_url, token: data.meeting_token };
  } catch {
    // Offline or aborted. The error itself is never kept: it is the request's.
    return { ok: false, problem: 'failed' };
  }
}

/**
 * Fire and forget: what happened to the call, for the backend's counts. A
 * failure is swallowed; the call goes on either way. Nothing is sent in a
 * preview: nobody pressed anything (project conventions, Preview as user).
 *
 * `keepalive`: the report outlives the page (openapi-fetch hands it to the
 * Request), for a leave counted as the tab closes or the page goes.
 */
export function reportCall(
  sessionId: string,
  report: { outcome: CallOutcome; type?: CallReason },
  { keepalive = false }: { keepalive?: boolean } = {},
): void {
  if (isPreviewing()) return;
  const body = report.type
    ? { outcome: report.outcome, type: report.type }
    : { outcome: report.outcome };
  void api.POST('/api/v1/sessions/{session_id}/call-report', {
    params: { path: { session_id: sessionId } },
    body,
    ...(keepalive && { keepalive: true }),
  }).catch(() => {});
}
