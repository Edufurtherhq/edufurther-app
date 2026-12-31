/**
 * The generated client over the real sign-in code and the real SDK: only
 * Supabase and our API are stand-ins.
 */
import {
  authCookies,
  clearCookies,
  configureAuth,
  fakeServer,
  fakeSession,
  storeSession,
} from '@/lib/vendor/supabase/_test/fakeAuth';

vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.test');
configureAuth();
const h = vi.hoisted(() => ({ blocked: false, resetIdentity: vi.fn() }));
vi.mock('@/lib/analytics/identity', () => ({ resetIdentity: () => h.resetIdentity() }));
vi.mock('@/lib/utils/push', () => ({ dropDeviceSubscription: async () => {} }));
vi.mock('@/lib/vendor/supabase/sdk', async (original) => {
  const real = await original<typeof import('@/lib/vendor/supabase/sdk')>();
  return {
    browserClient: () => {
      if (h.blocked) throw new Error('ChunkLoadError');
      return real.browserClient();
    },
  };
});
// Before the client is made: it keeps the fetch it finds.
const server = fakeServer();
const { api } = await import('./http');
const { loadedSdk } = await import('@/lib/vendor/supabase/loadSdk');

let good = '';
let asked: (string | null)[] = [];
server.other = (r) => {
  const sent = r.headers.get('Authorization');
  asked.push(sent);
  return Response.json({}, { status: sent === `Bearer ${good}` ? 200 : 401 });
};
beforeEach(() => {
  asked = [];
  server.refreshes = 0;
  clearCookies();
});
afterAll(() => loadedSdk()?.auth.dispose());

it('a 401 when the SDK can’t load is a failed call, not a sign-out', async () => {
  h.blocked = true;
  storeSession(fakeSession());
  await expect(api.GET('/api/v1/me')).rejects.toBeInstanceOf(TypeError);
  expect(h.resetIdentity).not.toHaveBeenCalled();
  expect(authCookies()).toHaveLength(1);
  h.blocked = false;
});

it('a 401 refreshes once and retries once with the new token', async () => {
  const old = fakeSession();
  storeSession(old);
  server.next = fakeSession({ n: 2 });
  good = server.next.access_token;
  const { response } = await api.GET('/api/v1/me');
  expect(response.status).toBe(200);
  expect(asked).toEqual([`Bearer ${old.access_token}`, `Bearer ${good}`]);
  expect(server.refreshes).toBe(1);
});

it('a guest’s call carries no token', async () => {
  await api.GET('/api/v1/me');
  expect(asked).toEqual([null]);
  expect(server.refreshes).toBe(0);
});

it('a 401 when Supabase can’t be reached is a failed call, not a sign-out', async () => {
  vi.useFakeTimers();
  storeSession(fakeSession());
  good = 'none';
  server.down = true;
  const call = api.GET('/api/v1/me').catch((e: unknown) => e);
  // The SDK tries for up to 30 s.
  await vi.advanceTimersByTimeAsync(40_000);
  expect(await call).toBeInstanceOf(TypeError);
  expect(h.resetIdentity).not.toHaveBeenCalled();
  expect(authCookies()).toHaveLength(1);
  server.down = false;
  vi.useRealTimers();
});

it('a 401 whose refresh is refused ends the session', async () => {
  storeSession(fakeSession({ user: 'u2' }));
  good = 'none';
  server.next = null;
  const { response } = await api.GET('/api/v1/me');
  expect(response.status).toBe(401);
  expect(h.resetIdentity).toHaveBeenCalledTimes(1);
  expect(authCookies()).toEqual([]);
});
