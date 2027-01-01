import type { LoginProvider } from '@/types/settings';
import { whenQuiet } from '@/lib/utils/whenQuiet';
import { within } from '@/lib/utils/within';
import { authConfigured } from './config';
import { AuthUnreachable, loadSdk, loadedSdk, whenSdkLoads } from './loadSdk';
import { readSessionCookie, sessionKeyName } from './sessionCookie';

/**
 * The browser's side of auth. A normal page view reads the session from its
 * cookie, which src/proxy.ts refreshed on the way in; the SDK (sdk.ts) loads
 * only when it is needed: to refresh, to sign in or out, and once a member's
 * page is quiet, to keep the session fresh. Only the SDK refreshes or writes.
 */
const available = () => authConfigured && typeof window !== 'undefined';

export type AuthFailure =
  'rateLimited' | 'invalidCode' | 'banned' | 'offline' | 'unavailable' | 'unknown';

/**
 * `invalidCode` covers expired codes too: Supabase answers both with
 * `otp_expired` ("Token has expired or is invalid"), so only the screen, which
 * knows when the code was sent, can tell them apart.
 */
function failure(err: { status?: number; code?: string; message?: string } | null): AuthFailure {
  if (!err) return 'unknown';
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'offline';
  if (err.code === 'user_banned') return 'banned';
  if (err.status === 429 || err.code === 'over_email_send_rate_limit') return 'rateLimited';
  if (err.code === 'otp_expired' || err.code === 'otp_invalid' || err.status === 403)
    return 'invalidCode';
  if (err.status === 0 || err.message === 'Failed to fetch') return 'offline';
  return 'unknown';
}

/** The SDK never arrived, so nothing was asked of Supabase. */
const notLoaded = (): AuthFailure => (navigator.onLine === false ? 'offline' : 'unavailable');

export type SessionState = { status: 'none' } | { status: 'present'; userId: string };

/**
 * The SDK's own margin (auth-js EXPIRY_MARGIN_MS): its getSession refreshes a
 * token with less than this left, so up to there the cookie's token is exactly
 * what it would answer.
 */
const REFRESH_MARGIN_MS = 90_000;

/** By name: the SDK's own check would bring it into the first load. */
const unreachable = (error: { name?: string } | null) => error?.name === 'AuthRetryableFetchError';

/**
 * The session to act with now, refreshed by the SDK when near expiry; null when
 * signed out. Rejects (AuthUnreachable) when it must be refreshed and neither the
 * SDK nor Supabase can be reached: like a dropped connection, never a sign-out.
 */
async function liveSession(): Promise<{ accessToken: string; userId: string } | null> {
  if (!available()) return null;
  const stored = await readSessionCookie();
  if (stored.status === 'none') return null;
  if (stored.status === 'present' && stored.msLeft > REFRESH_MARGIN_MS) return stored;
  try {
    const { data, error } = await (await loadSdk()).auth.getSession();
    if (data.session) {
      return { accessToken: data.session.access_token, userId: data.session.user.id };
    }
    // Refused (the SDK has cleared the cookie), or signed out: no session.
    if (!unreachable(error)) return null;
    throw new AuthUnreachable('The sign-in service could not be reached');
  } catch (e) {
    // Read again: trying takes the SDK up to 30 s, and the cookie may have moved on.
    const now = await readSessionCookie();
    if (now.status === 'none') return null;
    // Can't be refreshed now, but still good: the SDK, too, keeps such a token in use.
    if (now.status === 'present' && now.msLeft > 0) return now;
    throw e;
  }
}

/** Current access token; see liveSession. */
export async function getAccessToken(): Promise<string | null> {
  return (await liveSession())?.accessToken ?? null;
}

/**
 * The signed-in user's id, read now: right after sign-in the session store
 * (onSessionChange) may not have caught up yet. Null when signed out, or when
 * it can't be told.
 */
export async function sessionUserId(): Promise<string | null> {
  try {
    return (await liveSession())?.userId ?? null;
  } catch {
    // An expired token still says whose session this is.
    const stored = await readSessionCookie();
    return stored.status === 'present' ? stored.userId : null;
  }
}

/**
 * Force a refresh (after a 401). Null when it is refused, which ends the session.
 * Rejects (AuthUnreachable) when the SDK or Supabase can't be reached: nothing was refused.
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (!available()) return null;
  const { data, error } = await (await loadSdk()).auth.refreshSession();
  if (unreachable(error)) throw new AuthUnreachable('The sign-in service could not be reached');
  return error ? null : (data.session?.access_token ?? null);
}

/** Fetch the SDK ahead of a sign-in, so the first press doesn't wait for it. */
export function prepareSignIn(): void {
  if (available()) loadSdk().catch(() => {});
}

/**
 * Email a one-time code (and a magic link) to `email`. Passwordless: the same
 * call signs up a new address, so "Log in" and "Sign up" are one flow.
 */
export async function sendEmailCode(
  email: string,
  redirectTo: string,
): Promise<{ ok: true } | { ok: false; reason: AuthFailure }> {
  if (!available()) return { ok: false, reason: 'unavailable' };
  const sb = await loadSdk().catch(() => null);
  if (!sb) return { ok: false, reason: notLoaded() };
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: redirectTo },
  });
  return error ? { ok: false, reason: failure(error) } : { ok: true };
}

/**
 * Hand the browser to Google's consent screen. Supabase sends it back to
 * `redirectTo` with a one-time `code` (PKCE; the verifier is in a cookie, so
 * /auth/callback can swap it server-side, exactly as the magic link does).
 *
 * The SDK builds the URL itself and calls location.assign, so it reports no
 * error of its own — a refusal by Google or Supabase can only arrive on the
 * way back, at the callback. What it can do is throw before leaving (writing
 * the PKCE verifier cookie fails, say), and an unhandled rejection there would
 * leave the button busy for ever. Hence the catch.
 */
export async function signInWithGoogle(
  redirectTo: string,
): Promise<{ ok: true } | { ok: false; reason: AuthFailure }> {
  if (!available()) return { ok: false, reason: 'unavailable' };
  const sb = await loadSdk().catch(() => null);
  if (!sb) return { ok: false, reason: notLoaded() };
  try {
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    return error ? { ok: false, reason: failure(error) } : { ok: true };
  } catch (e) {
    return { ok: false, reason: failure(e as { message?: string }) };
  }
}

export async function verifyEmailCode(
  email: string,
  code: string,
): Promise<{ ok: true } | { ok: false; reason: AuthFailure }> {
  if (!available()) return { ok: false, reason: 'unavailable' };
  const sb = await loadSdk().catch(() => null);
  if (!sb) return { ok: false, reason: notLoaded() };
  const { error } = await sb.auth.verifyOtp({ email, token: code, type: 'email' });
  return error ? { ok: false, reason: failure(error) } : { ok: true };
}

/** How recently a Google identity must have been added to count as "just linked". */
const JUST_LINKED_MS = 10 * 60 * 1000;

export type SignedInUser = {
  email: string | null;
  /** Google's given / family names, when the person signed in with Google. */
  givenName: string | null;
  familyName: string | null;
  /** Google's whole name (`full_name`, else `name`): Supabase's Google identity carries only these. */
  fullName: string | null;
  /**
   * Google was added just now to an account that already had another way in
   * (Supabase links a verified email automatically): the "Google is now
   * linked" toast. Read from the identities, as the backend can't see it.
   */
  googleJustLinked: boolean;
  /**
   * The ways in this account has (`app_metadata.providers`, else the
   * identities), e.g. ['email', 'google'].
   */
  providers: string[];
  /**
   * How they log in, for Settings' "How you log in": Google when the account
   * has a Google identity (it signed up with Google or linked it), else the
   * email code. Passwordless, so the code always works too.
   */
  loginProvider: LoginProvider;
};

function text(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

/** What the signed-in Supabase user says about itself; null when signed out or it can't be read. */
export async function signedInUser(now = Date.now()): Promise<SignedInUser | null> {
  if (!available()) return null;
  const sb = await loadSdk().catch(() => null);
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const ids = user.identities ?? [];
  const google = ids.find((i) => i.provider === 'google');
  const others = ids.some((i) => i.provider !== 'google');
  const addedAt = google?.created_at ? Date.parse(google.created_at) : NaN;
  const meta = (google?.identity_data ?? user.user_metadata ?? {}) as Record<string, unknown>;
  const app = (user.app_metadata ?? {}) as { provider?: unknown; providers?: unknown };
  const listed = Array.isArray(app.providers)
    ? app.providers.filter((p): p is string => typeof p === 'string')
    : [];
  const providers = listed.length ? listed : [...new Set(ids.map((i) => i.provider))];
  const viaGoogle = !!google || app.provider === 'google' || providers.includes('google');
  return {
    email: user.email ?? null,
    givenName: google ? text(meta.given_name) : null,
    familyName: google ? text(meta.family_name) : null,
    fullName: google ? (text(meta.full_name) ?? text(meta.name)) : null,
    googleJustLinked: !!google && others && now - addedAt < JUST_LINKED_MS,
    providers,
    loginProvider: viaGoogle ? 'google' : 'email',
  };
}

/** Past this, Logout stops waiting for Supabase and ends the session here. */
export const SIGN_OUT_TIMEOUT_MS = 3000;

/**
 * End this device's session through the SDK ('local'; the backend sees the
 * token stop arriving), loading it if need be. A stalled request (captive
 * portal, a slow refresh) would leave Logout doing nothing, so it is bounded.
 */
async function endLocally(): Promise<{ error: unknown }> {
  const ended = loadSdk()
    .then((sb) => sb.auth.signOut({ scope: 'local' }))
    .catch((e: unknown) => ({ error: e }));
  return (await within(SIGN_OUT_TIMEOUT_MS, ended)) ?? { error: new Error('sign-out timed out') };
}

export async function signOut(): Promise<void> {
  if (!available()) return;
  const { error } = await endLocally();
  // The SDK keeps the session when it can't refresh it first (Supabase
  // unreachable), didn't finish or never loaded. Logging out must still end it
  // here: drop the auth cookies; the token then expires on its own.
  if (error) {
    clearAuthCookies();
    tellOtherTabs();
    // A refresh still in flight could write a new session cookie while /login
    // loads, leaving the user signed in after Logout. Stop the SDK's own
    // refreshing, and clear once more as this page goes: after `pagehide`
    // nothing on it can run.
    void loadedSdk()?.auth.stopAutoRefresh();
    window.addEventListener('pagehide', clearAuthCookies, { once: true });
  }
}

/**
 * What the SDK posts to the other tabs as it signs out (auth-js
 * _notifyAllSubscribers), for when it couldn't: without it they would stay drawn
 * as signed in. It carries no part of the session.
 */
function tellOtherTabs() {
  try {
    const channel = new BroadcastChannel(sessionKeyName());
    channel.postMessage({ event: 'SIGNED_OUT', session: null });
    channel.close();
  } catch {
    // Not in this browser: they find out on their next call.
  }
}

/**
 * End this device's session and stay on the page (the sign-in screen's "Use a
 * different email"). Unlike signOut, nothing is forced: no cookie sweep, no
 * stopping the SDK's refresh, as the person signs in again right here.
 *
 * The SDK's error isn't the answer: on a network error it still drops the
 * session here and reports the error, and a sign-out past the time limit may
 * finish in the background. So whether a session remains is asked of the SDK
 * itself, or of the cookie when it never loaded; false only when one does.
 */
export async function endSessionHere(): Promise<boolean> {
  if (!available()) return true;
  const { error } = await endLocally();
  if (!error) return true;
  const sb = loadedSdk();
  if (!sb) return (await readSessionCookie()).status === 'none';
  try {
    const { data } = await sb.auth.getSession();
    return !data.session;
  } catch {
    return false;
  }
}

/**
 * The SDK's session cookies (`sb-<project>-auth-token`, chunked as `.0`, `.1`…)
 * and the PKCE verifiers beside them (`-code-verifier`, and one per started flow
 * with their index). The SDK deletes a verifier only when an exchange succeeds,
 * so a sign-in someone abandoned leaves one behind for 400 days — on a shared
 * machine, past the logout that was meant to clear it.
 */
function clearAuthCookies() {
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0]?.trim();
    if (
      name &&
      /^sb-.+-auth-token(\.\d+|(-flows?(-[\w-]+)?)?-code-verifier(\.\d+)?)?$/.test(name)
    ) {
      document.cookie = `${name}=; Max-Age=0; path=/`;
    }
  }
}

/**
 * Subscribe to sign-in / sign-out / refresh. Answers at once with the current
 * state; returns the unsubscribe function.
 *
 * The first answer is the cookie's. Then:
 * - signed in: the SDK loads once the page is quiet and takes over, which also
 *   keeps the token fresh in a tab left open;
 * - signed out: it isn't loaded. Whoever signs in here loads it, and it takes
 *   over from then;
 * - the cookie can't answer (expired, unreadable): the SDK loads now and does.
 *
 * Until it takes over, another tab signing in or out is noticed as the SDK
 * notices it: by the message it posts to the other tabs, and on coming back to
 * this one. The message only says "look": it carries tokens, which aren't read.
 */
export function onSessionChange(cb: (s: SessionState) => void): () => void {
  if (!available()) {
    cb({ status: 'none' });
    return () => {};
  }
  let ended = false;
  let sdkOn = false;
  // A session with time left waits for the page to go quiet, once.
  let quiet: 'no' | 'waiting' | 'yes' = 'no';
  const report = (userId: string | null) => {
    if (ended) return;
    cb(userId === null ? { status: 'none' } : { status: 'present', userId });
  };

  const look = async () => {
    const stored = await readSessionCookie();
    if (ended || sdkOn) return;
    if (stored.status === 'none') return report(null);
    const msLeft = stored.status === 'present' ? stored.msLeft : 0;
    if (stored.status === 'present' && msLeft > 0) report(stored.userId);
    if (quiet !== 'yes' && msLeft > REFRESH_MARGIN_MS) {
      if (quiet === 'waiting') return;
      quiet = 'waiting';
      return whenQuiet(() => {
        quiet = 'yes';
        void look();
      });
    }
    // Can't load now: said nothing, and the next look tries again.
    loadSdk().catch(() => {});
  };

  const again = () => void look();
  const onVisible = () => {
    if (document.visibilityState === 'visible') again();
  };
  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel(sessionKeyName());
    channel.addEventListener('message', again);
  } catch {
    // Not in this browser: coming back to the tab still looks.
  }
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', again);
  const stopLooking = () => {
    channel?.close();
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('online', again);
  };

  let unsubscribe = () => {};
  const cancelWait = whenSdkLoads((sb) => {
    sdkOn = true;
    stopLooking();
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      if (session) return report(session.user.id);
      if (event !== 'INITIAL_SESSION') return report(null);
      // The SDK's opening word is also null when a refresh couldn't reach
      // Supabase. That isn't a sign-out while the cookie stands: the member's
      // calls then fail as unreachable. A real one clears it.
      void readSessionCookie().then((stored) =>
        report(stored.status === 'present' ? stored.userId : null),
      );
    });
    unsubscribe = () => data.subscription.unsubscribe();
  });

  void look();
  return () => {
    ended = true;
    cancelWait();
    stopLooking();
    unsubscribe();
  };
}
