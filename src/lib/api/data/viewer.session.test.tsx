/**
 * What the app shows a member whose token expired while Supabase can't be
 * reached: the real viewer, client and SDK, over stand-in servers.
 */
import { act, renderHook } from '@testing-library/react';
import {
  authCookies,
  configureAuth,
  fakeServer,
  fakeSession,
  storeSession,
} from '@/lib/vendor/supabase/_test/fakeAuth';
import { queryWrapper } from '@/test-utils/query';

vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.test');
configureAuth();
vi.mock('next/navigation', () => ({ usePathname: () => '/home' }));
vi.mock('@/lib/utils/push', () => ({ dropDeviceSubscription: async () => {} }));
// Before the client is made: it keeps the fetch it finds.
const server = fakeServer();
const { useViewer } = await import('./viewer');
const { loadedSdk } = await import('@/lib/vendor/supabase/loadSdk');
await import('@/lib/vendor/supabase/sdk');

// Kept from before the fake timers: the SDK's import() takes real time.
const realTimeout = globalThis.setTimeout;
const pass = (ms: number) =>
  act(async () => {
    await new Promise((r) => realTimeout(r, 50));
    await vi.advanceTimersByTimeAsync(ms);
  });

beforeAll(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterAll(async () => {
  await loadedSdk()?.auth.dispose();
  vi.useRealTimers();
});

it('the account error with its retry, then the member; a refusal is still a guest', async () => {
  const authorised: boolean[] = [];
  server.other = (r) => {
    authorised.push(r.headers.has('Authorization'));
    return Response.json({ id: 'b1', email: 'a@example.test', first_name: 'Ada' });
  };
  storeSession(fakeSession({ left: -600 }));
  server.down = true;
  const { result } = renderHook(() => useViewer(), { wrapper: queryWrapper() });
  expect(result.current.kind).toBe('loading');
  // The SDK tries for up to 30 s; then never a guest, and never still loading.
  await pass(40_000);
  expect(result.current.kind).toBe('error');
  expect(authorised).toEqual([]);

  // Back: the retry on that screen works (the SDK rests for 60 s after a failure).
  server.down = false;
  server.next = fakeSession({ n: 2, left: 300 });
  await pass(60_000);
  if (result.current.kind === 'error') result.current.retry();
  await pass(1000);
  expect(result.current).toMatchObject({ kind: 'member', firstName: 'Ada' });
  expect(authorised.every(Boolean)).toBe(true);

  // Supabase answers, and says no.
  server.next = null;
  await pass(400_000);
  expect(result.current.kind).toBe('guest');
  expect(authCookies()).toEqual([]);
});
