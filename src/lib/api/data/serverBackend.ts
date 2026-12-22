import { headers } from 'next/headers';
import createClient, { type Client } from 'openapi-fetch';
import type { paths } from '@/lib/api/generated/schema';
import { backendOrigin, proxySecretHeaders } from '@/lib/backend';
import { requestOrigin } from '@/lib/utils/requestOrigin';

/**
 * Server-only: the backend a server-side call goes to, or null when there is
 * none. Mock mode follows home.ts: NEXT_PUBLIC_MOCK_VIEWER set (local dev, CI)
 * means the in-app mock, on this app's own origin, which itself answers only
 * when ENABLE_MOCK_API=1. Otherwise the backend the proxy forwards to: the one
 * the origin-lock secret may go to. Every server-side call reaches it through
 * `serverClient`.
 */
export function serverBackend(origin: string): { base: string; mock: boolean } | null {
  if (process.env.NEXT_PUBLIC_MOCK_VIEWER) return { base: `${origin}/api/mock`, mock: true };
  const base = backendOrigin();
  return base ? { base, mock: false } : null;
}

/**
 * This app's origin for `serverBackend`, read from the request only in mock
 * mode, the one case that uses it: a route that reads no headers can stay
 * cached (the mentor link preview's revalidate).
 */
export async function mockOrigin(): Promise<string> {
  if (!process.env.NEXT_PUBLIC_MOCK_VIEWER) return '';
  return requestOrigin(await headers());
}

/**
 * The one rule for the origin-lock secret (backend #426): it goes only to
 * BACKEND_URL's origin, the backend src/proxy.ts forwards /api/v1 to. Never to
 * the in-app mock (this app's own origin) or any other host.
 */
function isRealBackend(base: string): boolean {
  const backend = backendOrigin();
  return backend !== null && base === backend;
}

/** One server-side call's client: what it calls, as whom, and how long it waits. */
export type ServerClient = {
  api: Client<paths>;
  /** The in-app mock (NEXT_PUBLIC_MOCK_VIEWER), not the backend. */
  mock: boolean;
  /**
   * The origin-lock header (only to the real backend) and the member's Bearer
   * token, if any. Read when the call is made, inside the caller's try, so a
   * secret the backend would refuse falls back like any failed call.
   */
  headers: () => Record<string, string>;
  /** A fresh deadline of the caller's timeout; call it again for a new leg. */
  signal: () => AbortSignal;
};

/**
 * Server-only: the one way a server-side call reaches the backend (or, in
 * mock mode, the in-app mock). The server's own instance per call: http.ts's
 * client is for the browser (same-origin base, the SDK's token). These calls
 * skip the proxy, so the origin-lock header goes with them by the one rule
 * above. `token`: the member's access token, sent as a Bearer when given.
 * Null when there is no backend. The secret is never logged or returned
 * anywhere else.
 */
export function serverClient(
  origin: string,
  { token = null, timeoutMs }: { token?: string | null; timeoutMs: number },
): ServerClient | null {
  const target = serverBackend(origin);
  if (!target) return null;
  return {
    api: createClient<paths>({ baseUrl: target.base }),
    mock: target.mock,
    headers: () => ({
      ...(isRealBackend(target.base) ? proxySecretHeaders() : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    signal: () => AbortSignal.timeout(timeoutMs),
  };
}

/** A chat app's crawler waits a few seconds at most: answer with the fallback first. */
export const PREVIEW_LOOKUP_TIMEOUT_MS = 3000;

/** What `serverRead` adds to every call: the origin-lock header and the timeout. */
export type ServerReadInit = { headers: Record<string, string>; signal: AbortSignal };

/**
 * Server-only: one public read for a link preview, with no token, through
 * `serverClient`. Null when there is no backend, no data or any failure: the
 * caller draws its fallback, never an error.
 */
export async function serverRead<T>(
  origin: string,
  read: (api: Client<paths>, init: ServerReadInit) => Promise<{ data?: T }>,
): Promise<T | null> {
  const client = serverClient(origin, { timeoutMs: PREVIEW_LOOKUP_TIMEOUT_MS });
  if (!client) return null;
  try {
    const { data } = await read(client.api, { headers: client.headers(), signal: client.signal() });
    return data ?? null;
  } catch {
    return null;
  }
}
