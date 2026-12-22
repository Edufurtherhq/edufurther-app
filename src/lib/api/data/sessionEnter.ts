import createClient from 'openapi-fetch';
import type { paths } from '@/lib/api/generated/schema';
import { proxySecretHeaders } from '@/lib/backend';
import { serverBackend as backend } from './serverBackend';
import { safeMeetingUrl } from '@/lib/utils/bookings';
import { meetLink, type EnterProblem } from '@/lib/utils/sessionEnter';

/**
 * Server-only: what `/sessions/{id}/enter` (#207, ADR 0009) and
 * `/sessions/{id}/meet` (decision 392) do. Each records the arrival as the
 * signed-in person and answers with where to send the browser. The call link
 * never reaches the page; it is only ever a redirect target.
 */
export type EnterOutcome =
  /** Into the call. */
  | { to: 'call'; url: string }
  /** Back to the session page, saying why when there is something to say. */
  | { to: 'page'; problem?: EnterProblem }
  /** Signed out (or the token was refused): sign in, then back to the page. */
  | { to: 'login' };

/**
 * The backend's status for each step this request sent, for the route's log
 * line (the 11 Dec Join incident). Numbers only: never the link or the token.
 */
export type EnterStatuses = { move?: number; join?: number; door?: number };

/** Where to go, and what the backend answered on the way. */
export type EnterResult = EnterOutcome & { statuses: EnterStatuses };

/**
 * The budget for one leg of a request: /join and, after a 409, /door share
 * one, so Join waits at most this long. The move adds a Meet to the calendar
 * event (Google's write, the slow part), so the /join after it gets a leg of
 * its own (`fresh`) rather than what the move left.
 */
export const ENTER_TIMEOUT_MS = 8000;

/** Statuses that mean "not this person's session to enter": the page shows its own not-found. */
const NOT_YOURS = new Set([403, 404, 422]);

type Answer = { status: number; url: string | null; type?: string };
type Step = 'move' | 'join' | 'door';
/** One backend step; `fresh` starts a new leg of the budget (`ENTER_TIMEOUT_MS`). */
type Call = (step: Step, leg?: { fresh: boolean }) => Promise<Answer>;

const PATHS = {
  move: '/api/v1/sessions/{session_id}/move-to-meet',
  join: '/api/v1/sessions/{session_id}/join',
  door: '/api/v1/sessions/{session_id}/door',
} as const satisfies Record<Step, keyof paths>;

/** What an entry route hands its backend steps. */
export type EnterInput = {
  sessionId: string;
  /** The token the proxy just verified for this path; null when signed out. */
  accessToken: string | null;
  /** This app's origin, for the mock. */
  origin: string;
};

/**
 * Runs `steps` as the signed-in person against the backend (or the mock), one
 * deadline for all of them. Shared by both entry routes, so they sign in,
 * time out and fail the same way. Never sends `X-EF-Preview`: an admin's
 * preview lives in their tab, and a navigation acts as the admin, whom the
 * backend answers as a stranger (404), back to the page.
 */
async function asMember(
  { sessionId, accessToken, origin }: EnterInput,
  steps: (call: Call) => Promise<EnterOutcome>,
  /** What a network error or timeout reads as, from the steps that answered. */
  failedAs: (s: EnterStatuses) => EnterProblem = () => 'failed',
): Promise<EnterResult> {
  const statuses: EnterStatuses = {};
  const target = backend(origin);
  if (target?.mock) {
    // The mock viewer stands in for sign-in; a guest has none.
    if (process.env.NEXT_PUBLIC_MOCK_VIEWER === 'guest') return { to: 'login', statuses };
  } else if (!accessToken) {
    return { to: 'login', statuses };
  }
  if (!target) return { to: 'page', problem: 'failed', statuses };

  // The server's own instance, per request, as in home.ts.
  const api = createClient<paths>({ baseUrl: target.base });
  // The origin-lock header (backend #426) on the real backend: this call skips
  // the proxy. Never to the mock, which is this app's own origin.
  const headers: Record<string, string> = {
    ...(target.mock ? {} : proxySecretHeaders()),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };
  let deadline = AbortSignal.timeout(ENTER_TIMEOUT_MS);
  const call: Call = async (step, leg = { fresh: false }) => {
    if (leg.fresh) deadline = AbortSignal.timeout(ENTER_TIMEOUT_MS);
    const { data, error, response } = await api.POST(PATHS[step], {
      params: { path: { session_id: sessionId } },
      headers,
      cache: 'no-store',
      signal: deadline,
    });
    statuses[step] = response.status;
    const body = (error && typeof error === 'object' ? error : {}) as { type?: unknown };
    return {
      status: response.status,
      url: data ? safeMeetingUrl(data.meeting_url ?? null) : null,
      type: typeof body.type === 'string' ? body.type : undefined,
    };
  };

  try {
    return { ...(await steps(call)), statuses };
  } catch {
    // Network error or timeout. The error itself is never logged: the
    // request carries the token. The statuses say which step it got to.
    return { to: 'page', problem: failedAs(statuses), statuses };
  }
}

/** A 2xx: the step did what it was asked. */
const isOk = (status: number) => status >= 200 && status < 300;

/** Join and Rejoin (ADR 0009). */
export function enterSession(input: EnterInput): Promise<EnterResult> {
  return asMember(input, async (call) => {
    // /join records the first arrival and is safe to send twice. A 409 is the
    // server saying "not an arrival": someone coming back, or one too early or
    // late, which the door decides.
    const join = await call('join');
    if (join.status === 409) return answered(await call('door'), true);
    return answered(join, false);
  });
}

/**
 * Move to Google Meet (decision 392): the move, then /join, as the contract
 * asks (no press made before the move counts). Once only on the server: a
 * second move, by either party, hands back the same Meet. /join's link is the
 * way in; the move's own (a door's) when /join gives none, fails or is cut
 * off, so a Meet that now exists is never lost. Only ever a Google Meet link
 * (`meetLink`): anything else is a move that didn't give a way in.
 */
export function moveSessionToMeet(input: EnterInput): Promise<EnterResult> {
  return asMember(
    input,
    async (call) => {
      const move = await call('move');
      if (!isOk(move.status)) return moveRefused(move);
      const out = await joinAfterMove(call);
      const meet = out.to === 'call' ? meetLink(out.url) : null;
      if (meet) return { to: 'call', url: meet };
      // Moved, but /join gave no Meet: the move's own (a door's).
      const noWayIn = out.to === 'call' || (out.to === 'page' && WAY_IN_LOST.has(out.problem));
      if (!noWayIn) return out;
      const fallback = meetLink(move.url);
      if (fallback) return { to: 'call', url: fallback };
      return move.url || out.to === 'call' ? { to: 'page', problem: 'movefailed' } : out;
    },
    // Cut off before the move answered: it may or may not have moved, and the
    // page's next read says which.
    () => 'moveunknown',
  );
}

/** /join's answers after a move that leave the person without a way in. */
const WAY_IN_LOST = new Set<EnterProblem | undefined>(['nolink', 'failed']);

/** /join on its own leg; cut off (timeout or network), it reads as a failed /join. */
async function joinAfterMove(call: Call): Promise<EnterOutcome> {
  try {
    return answered(await call('join', { fresh: true }), false);
  } catch {
    return { to: 'page', problem: 'failed' };
  }
}

function answered(a: Answer, door: boolean): EnterOutcome {
  if (isOk(a.status)) {
    return a.url ? { to: 'call', url: a.url } : { to: 'page', problem: 'nolink' };
  }
  if (a.status === 401) return { to: 'login' };
  if (NOT_YOURS.has(a.status)) return { to: 'page' };
  if (door && a.status === 409) {
    return { to: 'page', problem: isProblem(a, 'join-window-closed') ? 'closed' : 'notopen' };
  }
  return { to: 'page', problem: 'failed' };
}

/**
 * Why the move didn't happen, in the page's codes. Nothing changed on the
 * server. Only the move's own refusals; sign-in and not-yours read as Join's.
 */
function moveRefused(a: Answer): EnterOutcome {
  if (a.status === 409) {
    // Arrivals have closed: the same rule, in the same words, as Join's.
    if (isProblem(a, 'join-window-closed')) return { to: 'page', problem: 'closed' };
    // No calendar event to add a Meet to: this session never can move.
    if (isProblem(a, 'no-meet-fallback')) return { to: 'page', problem: 'nomeet' };
    // No entry trouble any more (someone got in), or not open: nothing to move now.
    return { to: 'page', problem: 'nomove' };
  }
  // 502: Google couldn't add the Meet, safe to try again.
  if (a.status >= 500) return { to: 'page', problem: 'movefailed' };
  return answered(a, false);
}

const isProblem = (a: Answer, slug: string) => !!a.type?.endsWith(`/problems/${slug}`);
