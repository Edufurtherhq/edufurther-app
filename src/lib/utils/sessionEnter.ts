/**
 * Join and Rejoin are a link to our own route, `/sessions/{id}/enter`, which
 * records the arrival on the server and redirects to the call (#207, ADR 0009).
 * Shared by the proxy (which forwards the token to that path only), the route,
 * and the session page.
 */

import { safeMeetingUrl } from '@/lib/utils/bookings';

/**
 * A session id the route acts on: UUIDs on the real backend, short ids in the
 * mock. No dot on purpose: the proxy's matcher skips paths with a dot, and the
 * route must never act on a request the proxy didn't clean.
 */
export const SESSION_ID = /^[A-Za-z0-9_-]{1,128}$/;

/**
 * The entry routes, exactly, that get the access token besides `/`: Join's
 * `/enter` and Move to Google Meet's `/meet` (decision 392).
 */
const ENTER_PATH = /^\/sessions\/[A-Za-z0-9_-]{1,128}\/(enter|meet)$/;

export function isEnterPath(pathname: string): boolean {
  return ENTER_PATH.test(pathname);
}

/**
 * `inSafari`: the installed app on iOS asks the route to hand a Google Meet
 * call to Safari proper (ADR 0013). It only asks; the route decides.
 */
export function enterPath(sessionId: string, { inSafari = false } = {}): string {
  const path = `/sessions/${encodeURIComponent(sessionId)}/enter`;
  return inSafari ? `${path}?${OPEN_PARAM}=${OPEN_IN_SAFARI}` : path;
}

/**
 * Move to Google Meet (decision 392): a plain new-tab link to our route, which
 * moves the session, records the arrival and redirects to the Meet. The same
 * Safari hand-off as `enterPath`.
 */
export function meetPath(sessionId: string, { inSafari = false } = {}): string {
  const path = `/sessions/${encodeURIComponent(sessionId)}/meet`;
  return inSafari ? `${path}?${OPEN_PARAM}=${OPEN_IN_SAFARI}` : path;
}

/** The query parameter, and its one value, that ask for the Safari hand-off. */
export const OPEN_PARAM = 'open';
export const OPEN_IN_SAFARI = 'safari';

/** The one host the hand-off is for. Daily, Zoom and custom links never take it. */
const MEET_HOST = 'meet.google.com';

/**
 * The link, when it is a Google Meet: `safeMeetingUrl` (https, no sign-in
 * part) on exactly meet.google.com, no port. Null for anything else. The one
 * check for both the move route (decision 392: it only ever redirects to a
 * Meet) and the Safari hand-off.
 */
export function meetLink(value: string | null): string | null {
  const safe = safeMeetingUrl(value);
  if (!safe) return null;
  const url = new URL(safe);
  return url.hostname === MEET_HOST && !url.port ? url.href : null;
}

/**
 * The server's own Meet link as `x-safari-https://…`, which iOS 17+ opens in
 * Safari (signed in, and the Meet app can take over) rather than the
 * installed app's in-app sheet (ADR 0013). Null for anything that isn't a
 * Meet (`meetLink`): the caller then redirects as usual. Only ever given the
 * backend's link, never anything from the request.
 */
export function safariHandoff(callUrl: string): string | null {
  const meet = meetLink(callUrl);
  return meet ? `x-safari-${meet}` : null;
}

/**
 * The server's own link is a Daily room (EduFurther video): https on a
 * `*.daily.co` host. Only these run inside our call page (ADR 0016).
 */
export function isDailyRoom(callUrl: string): boolean {
  try {
    const url = new URL(callUrl);
    return url.protocol === 'https:' && url.hostname.endsWith('.daily.co');
  } catch {
    return false;
  }
}

/**
 * Where the video call sends a mentee when they leave it (Daily's exit
 * redirect, set by the backend): `?from=call`, so the review can open by itself.
 */
export const FROM_PARAM = 'from';
export const FROM_CALL = 'call';

/** The query parameter the route sends the page back with when it couldn't open the call. */
export const ENTER_PARAM = 'enter';

/**
 * Back from the move to Google Meet (decision 392): `nomove`, refused for now
 * (no entry trouble any more); `nomeet`, refused for good (no calendar event
 * to add a Meet to); `movefailed`, Google failed it (a 5xx, safe to try
 * again) or it gave no Meet; `moveunknown`, cut off before it answered.
 */
export const ENTER_PROBLEMS = [
  'nolink',
  'closed',
  'notopen',
  'failed',
  'nomove',
  'movefailed',
  'nomeet',
  'moveunknown',
] as const;
export type EnterProblem = (typeof ENTER_PROBLEMS)[number];

export function isEnterProblem(value: string | null | undefined): value is EnterProblem {
  return !!value && (ENTER_PROBLEMS as readonly string[]).includes(value);
}
