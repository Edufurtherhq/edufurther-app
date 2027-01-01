import { stringFromBase64URL } from '@supabase/ssr/dist/module/utils/base64url';
import { combineChunks, isChunkLike } from '@supabase/ssr/dist/module/utils/chunker';
import { parseCookieHeader } from '@supabase/ssr/dist/module/utils/helpers';
import { SUPABASE_URL } from './config';

/**
 * Reads the session @supabase/ssr keeps in `sb-<project>-auth-token` without
 * loading the SDK, so a normal page view needs none (ADR 0004, 2026-12-31).
 *
 * The format is the package's own, so its own helpers read it. They come by
 * file path, not from the package's index: the index also exports
 * createBrowserClient, and with it the whole SDK. That path is not a public
 * API, so the version is pinned and sessionCookie.contract.test.ts reads back
 * what the real client writes.
 *
 * The token is not verified here. It is only ever sent to our own API, which
 * verifies it; nothing here decides what anyone may do. Never log any of it.
 */
export type StoredSession =
  /** No session cookie: signed out. */
  | { status: 'none' }
  /** There, but not something we can read: only the SDK may say what it is. */
  | { status: 'unreadable' }
  | {
      status: 'present';
      accessToken: string;
      userId: string;
      /** Milliseconds until the token expires, by this device's clock; negative once past. */
      msLeft: number;
    };

const BASE64_PREFIX = 'base64-';

/** The SDK's storage key (supabase-js SupabaseClient): the cookie's name, and its BroadcastChannel's. */
export function sessionKeyName(): string {
  return `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;
}

type Cookies = ReturnType<typeof parseCookieHeader>;

/**
 * A sign-in landing on this page: `?code=` with this browser's PKCE verifier.
 * Ours land on /auth/callback; Supabase falls back to the site's address when it
 * refuses that one, and there only the SDK can finish it (it does so as it starts).
 */
function signInLanding(cookies: Cookies, key: string): boolean {
  return (
    new URLSearchParams(window.location.search).has('code') &&
    cookies.some((c) => c.name === `${key}-code-verifier`)
  );
}

function parseSession(value: string): StoredSession {
  const json = value.startsWith(BASE64_PREFIX)
    ? stringFromBase64URL(value.slice(BASE64_PREFIX.length))
    : value;
  const s = JSON.parse(json) as {
    access_token?: unknown;
    refresh_token?: unknown;
    expires_at?: unknown;
    user?: { id?: unknown } | null;
  } | null;
  const accessToken = s?.access_token;
  const userId = s?.user?.id;
  const expiresAt = s?.expires_at;
  if (
    typeof accessToken !== 'string' ||
    !accessToken ||
    typeof userId !== 'string' ||
    !userId ||
    typeof expiresAt !== 'number' ||
    !Number.isFinite(expiresAt) ||
    typeof s?.refresh_token !== 'string'
  ) {
    return { status: 'unreadable' };
  }
  return { status: 'present', accessToken, userId, msLeft: expiresAt * 1000 - Date.now() };
}

/** The stored session as it is now. Never throws. */
export async function readSessionCookie(): Promise<StoredSession> {
  try {
    const key = sessionKeyName();
    // One read, so every chunk is from the same moment.
    const cookies = parseCookieHeader(document.cookie);
    if (signInLanding(cookies, key)) return { status: 'unreadable' };
    if (!cookies.some((c) => isChunkLike(c.name, key))) return { status: 'none' };
    const value = await combineChunks(key, (name) => cookies.find((c) => c.name === name)?.value);
    return value ? parseSession(value) : { status: 'unreadable' };
  } catch {
    // Nothing of the error is kept: it can quote the cookie.
    return { status: 'unreadable' };
  }
}
