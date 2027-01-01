import { stringToBase64URL } from '@supabase/ssr/dist/module/utils/base64url';
import { createChunks } from '@supabase/ssr/dist/module/utils/chunker';

/**
 * A stand-in Supabase Auth server and cookie jar for tests that run the real
 * SDK. Every token here is made up.
 */
export const URL_ = 'https://proj.supabase.co';
export const KEY = 'sb-proj-auth-token';

export function configureAuth() {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', URL_);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon');
}

const part = (o: object) => stringToBase64URL(JSON.stringify(o));

export function fakeSession(
  opts: { user?: string; left?: number; n?: number; meta?: object } = {},
) {
  const { user = 'u1', left = 3600, n = 1, meta = {} } = opts;
  const expires_at = Math.floor(Date.now() / 1000) + left;
  return {
    access_token: `${part({ alg: 'none' })}.${part({ sub: user, exp: expires_at, n })}.fake`,
    refresh_token: `refresh-${user}-${n}`,
    token_type: 'bearer',
    expires_in: left,
    expires_at,
    user: { id: user, email: 'a@example.test', user_metadata: meta, identities: [] },
  };
}
export type FakeSession = ReturnType<typeof fakeSession>;

export const authCookies = () =>
  document.cookie
    .split('; ')
    .filter((c) => c.startsWith(KEY))
    .map((c) => c.split('=')[0]!);

export function clearCookies() {
  document.cookie.split(';').forEach((c) => {
    const n = c.split('=')[0]!.trim();
    if (n) document.cookie = `${n}=; Max-Age=0; path=/`;
  });
}

/** Puts a session in the jar as the proxy (or another tab) would. */
export function storeSession(s: object) {
  clearCookies();
  for (const { name, value } of createChunks(KEY, `base64-${part(s)}`)) {
    document.cookie = `${name}=${value}; path=/`;
  }
}

/** Supabase Auth over fetch. `next` is what a code or a refresh token buys. */
export function fakeServer() {
  const server = {
    next: null as FakeSession | null,
    down: false,
    refreshes: 0,
    calls: [] as string[],
    /** Anything that isn't Supabase (our API). */
    other: null as ((r: Request) => Response) | null,
  };
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!url.startsWith(URL_)) return server.other!(input as Request);
    if (server.down) throw new TypeError('Failed to fetch');
    const path = new URL(url).pathname.replace('/auth/v1/', '');
    server.calls.push(path);
    if (path === 'token') server.refreshes++;
    if (path === 'logout') return new Response(null, { status: 204 });
    if (path === 'token' || path === 'verify') {
      return server.next
        ? json(server.next)
        : json({ code: 'refresh_token_not_found', message: 'gone' }, 400);
    }
    return json({}, 404);
  });
  return server;
}
