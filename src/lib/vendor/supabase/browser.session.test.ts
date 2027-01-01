import type { SessionState } from './browser';
import {
  authCookies,
  clearCookies,
  configureAuth,
  fakeServer,
  fakeSession,
  KEY,
  storeSession,
} from './_test/fakeAuth';

/**
 * browser.ts over the real SDK and real cookies; only Supabase's server is a
 * stand-in. Each test is a fresh page.
 */
type Browser = typeof import('./browser');
let page: Browser;
let sdk: typeof import('./loadSdk');
let server: ReturnType<typeof fakeServer>;
/** Makes the SDK's file unreachable. */
let blocked = false;
let stops: (() => void)[] = [];

// Kept from before any fake timers: messages between tabs travel in real time.
const realTimeout = globalThis.setTimeout;
const settle = (ms = 30) => new Promise((r) => realTimeout(r, ms));

// The package keeps one client for as long as it is loaded, which here is the
// whole file: each page gets its own instead.
vi.mock('@supabase/ssr', async (original) => {
  const real = await original<typeof import('@supabase/ssr')>();
  return {
    ...real,
    createBrowserClient: (url: string, key: string, options: object) => {
      if (blocked) throw new Error('ChunkLoadError');
      return real.createBrowserClient(url, key, { ...options, isSingleton: false });
    },
  };
});

async function openPage() {
  vi.resetModules();
  page = await import('./browser');
  sdk = await import('./loadSdk');
  await import('./sdk');
}

const watch = () => {
  const seen: string[] = [];
  const stop = page.onSessionChange((s: SessionState) =>
    seen.push(s.status === 'present' ? s.userId : 'none'),
  );
  stops.push(stop);
  return { seen, stop };
};
const otherTabSays = (event: string) => {
  const ch = new BroadcastChannel(KEY);
  ch.postMessage({ event, session: null });
  stops.push(() => ch.close());
};
/** Past the page's quiet: load + 2.5 s + idle. */
const goQuiet = async () => {
  await vi.advanceTimersByTimeAsync(3000);
  await settle();
  await vi.advanceTimersByTimeAsync(10);
};
/** The page as another tab has it: its own copy of everything, the cookies shared. */
const inAnotherTab = async (withSdk: boolean) => {
  const { seen } = watch();
  if (withSdk) {
    const other = await sdk.loadSdk();
    stops.push(() => void other.auth.dispose());
  }
  await settle();
  expect(seen.at(-1)).toBe('u1');
  await openPage();
  return seen;
};
const visible = () => document.dispatchEvent(new Event('visibilitychange'));

beforeEach(async () => {
  configureAuth();
  blocked = false;
  clearCookies();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  server = fakeServer();
  await openPage();
});
afterEach(async () => {
  stops.forEach((s) => s());
  stops = [];
  await sdk.loadedSdk()?.auth.dispose();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('getAccessToken', () => {
  it('a token with time left comes from the cookie, without the SDK', async () => {
    const s = fakeSession();
    storeSession(s);
    expect(await page.getAccessToken()).toBe(s.access_token);
    expect(await page.sessionUserId()).toBe('u1');
    await settle();
    expect(sdk.loadedSdk()).toBeNull();
  });

  it('signed out: null, without the SDK', async () => {
    expect(await page.getAccessToken()).toBeNull();
    expect(sdk.loadedSdk()).toBeNull();
  });

  it.each([
    ['near expiry', 60],
    ['expired (a tab left idle)', -600],
  ])('%s: ten calls at once make one refresh and share its token', async (_, left) => {
    storeSession(fakeSession({ left }));
    server.next = fakeSession({ n: 2 });
    const got = await Promise.all(Array.from({ length: 10 }, () => page.getAccessToken()));
    expect(new Set(got)).toEqual(new Set([server.next.access_token]));
    expect(server.refreshes).toBe(1);
    // The next call is the cookie's again.
    expect(await page.getAccessToken()).toBe(server.next.access_token);
    expect(server.refreshes).toBe(1);
  });

  it('unreadable: the SDK decides', async () => {
    document.cookie = `${KEY}=base64-@@@; path=/`;
    expect(await page.getAccessToken()).toBeNull();
    expect(sdk.loadedSdk()).not.toBeNull();
  });

  it('expired, and the refresh token refused: signed out', async () => {
    storeSession(fakeSession({ left: -600 }));
    expect(await page.getAccessToken()).toBeNull();
    expect(authCookies()).toEqual([]);
  });

  it('ten forced refreshes at once (401s) are one', async () => {
    storeSession(fakeSession());
    server.next = fakeSession({ n: 2 });
    const got = await Promise.all(Array.from({ length: 10 }, () => page.refreshAccessToken()));
    expect(new Set(got)).toEqual(new Set([server.next.access_token]));
    expect(server.refreshes).toBe(1);
  });

  it('right after signing in, the new session', async () => {
    server.next = fakeSession({ user: 'u9' });
    expect(await page.verifyEmailCode('a@b.co', '123456')).toEqual({ ok: true });
    expect(await page.getAccessToken()).toBe(server.next.access_token);
    expect(await page.sessionUserId()).toBe('u9');
  });
});

describe('onSessionChange', () => {
  it('signed in: answers from the cookie, and the SDK takes over once the page is quiet', async () => {
    vi.useFakeTimers();
    storeSession(fakeSession());
    const { seen } = watch();
    await vi.advanceTimersByTimeAsync(0);
    expect(seen).toEqual(['u1']);
    expect(sdk.loadedSdk()).toBeNull();
    await goQuiet();
    expect(sdk.loadedSdk()).not.toBeNull();
    // Never 'none' on the way.
    expect(new Set(seen)).toEqual(new Set(['u1']));
    expect(server.refreshes).toBe(0);
  });

  it('then keeps the token fresh in a tab left open', async () => {
    vi.useFakeTimers();
    storeSession(fakeSession({ left: 300 }));
    const { seen } = watch();
    await goQuiet();
    server.next = fakeSession({ n: 2, left: 7200 });
    await vi.advanceTimersByTimeAsync(240_000);
    expect(server.refreshes).toBe(1);
    expect(new Set(seen)).toEqual(new Set(['u1']));
  });

  it('a guest: none, and the SDK never loads on its own', async () => {
    vi.useFakeTimers();
    const { seen } = watch();
    await vi.advanceTimersByTimeAsync(60_000);
    visible();
    await settle();
    expect(new Set(seen)).toEqual(new Set(['none']));
    expect(sdk.loadedSdk()).toBeNull();
  });

  it('a guest who signs in here is reported', async () => {
    const { seen } = watch();
    await settle();
    server.next = fakeSession({ user: 'u9' });
    await page.verifyEmailCode('a@b.co', '123456');
    await vi.waitFor(() => expect(seen.at(-1)).toBe('u9'));
  });

  it.each([
    ['its message', () => otherTabSays('SIGNED_IN')],
    ['coming back to this tab', visible],
  ])('a guest learns of a sign-in in another tab by %s', async (_, nudge) => {
    vi.useFakeTimers();
    const { seen } = watch();
    await settle();
    expect(seen).toEqual(['none']);
    storeSession(fakeSession({ user: 'u7' }));
    nudge();
    await settle();
    expect(seen.at(-1)).toBe('u7');
    expect(sdk.loadedSdk()).toBeNull();
    await goQuiet();
    expect(sdk.loadedSdk()).not.toBeNull();
  });

  it('a sign-out in another tab is noticed before the SDK is here, and after', async () => {
    vi.useFakeTimers();
    storeSession(fakeSession());
    const { seen } = watch();
    await settle();
    expect(seen).toEqual(['u1']);
    clearCookies();
    otherTabSays('SIGNED_OUT');
    await settle();
    expect(seen.at(-1)).toBe('none');
    expect(sdk.loadedSdk()).toBeNull();

    storeSession(fakeSession());
    otherTabSays('SIGNED_IN');
    await settle();
    await goQuiet();
    expect(sdk.loadedSdk()).not.toBeNull();
    expect(seen.at(-1)).toBe('u1');
    clearCookies();
    otherTabSays('SIGNED_OUT');
    await settle();
    expect(seen.at(-1)).toBe('none');
  });

  it('nudged while the page loads: reported each time, but the SDK still waits, once', async () => {
    vi.useFakeTimers();
    storeSession(fakeSession());
    const { seen } = watch();
    await settle();
    const timers = vi.getTimerCount();
    for (const nudge of [visible, () => otherTabSays('TOKEN_REFRESHED'), visible]) {
      nudge();
      await settle();
    }
    expect(seen).toEqual(['u1', 'u1', 'u1', 'u1']);
    expect(sdk.loadedSdk()).toBeNull();
    expect(vi.getTimerCount()).toBe(timers);
    await goQuiet();
    expect(sdk.loadedSdk()).not.toBeNull();
  });

  it('signing out here is reported, and the cookies go', async () => {
    storeSession(fakeSession());
    const { seen } = watch();
    await vi.waitFor(() => expect(seen).toEqual(['u1']));
    await page.signOut();
    await vi.waitFor(() => expect(seen.at(-1)).toBe('none'));
    expect(authCookies()).toEqual([]);
    expect(server.calls).toContain('logout');
  });

  it('expired on arrival: the SDK answers, once it has refreshed', async () => {
    storeSession(fakeSession({ left: -600 }));
    server.next = fakeSession({ n: 2 });
    const { seen } = watch();
    await vi.waitFor(() => expect(seen.at(-1)).toBe('u1'));
    expect(seen).not.toContain('none');
    expect(server.refreshes).toBe(1);
  });

  it('expired on arrival, and Supabase unreachable: still the member, whose calls fail', async () => {
    vi.useFakeTimers();
    storeSession(fakeSession({ left: -600 }));
    server.down = true;
    const { seen } = watch();
    const asked = page.getAccessToken().catch((e: unknown) => e);
    await settle();
    await vi.advanceTimersByTimeAsync(40_000);
    await settle();
    expect(new Set(seen)).toEqual(new Set(['u1']));
    expect(await asked).toBeInstanceOf(TypeError);
    expect(await page.sessionUserId()).toBe('u1');
    expect(authCookies()).toEqual([KEY]);
  });

  it('expired on arrival, and the refresh refused: signed out', async () => {
    storeSession(fakeSession({ left: -600 }));
    const { seen } = watch();
    await vi.waitFor(() => expect(seen.at(-1)).toBe('none'));
    expect(seen).not.toContain('u1');
    expect(authCookies()).toEqual([]);
  });

  it('expired since, and Supabase unreachable as the SDK arrives: still signed in', async () => {
    vi.useFakeTimers();
    storeSession(fakeSession({ left: 100 }));
    const { seen } = watch();
    await vi.advanceTimersByTimeAsync(0);
    vi.setSystemTime(Date.now() + 200_000);
    server.down = true;
    visible();
    await settle();
    // The SDK tries for up to 30 s before it gives its first word.
    await vi.advanceTimersByTimeAsync(40_000);
    await settle();
    expect(sdk.loadedSdk()).not.toBeNull();
    expect(new Set(seen)).toEqual(new Set(['u1']));
  });

  it('unsubscribed before the SDK arrives: it hears nothing more', async () => {
    storeSession(fakeSession());
    const { seen, stop } = watch();
    stop();
    server.next = fakeSession({ user: 'u9' });
    await page.verifyEmailCode('a@b.co', '123456');
    await settle();
    expect(seen).toEqual([]);
  });

  it('unsubscribed after: it hears nothing more', async () => {
    const { seen, stop } = watch();
    await sdk.loadSdk();
    await settle();
    stop();
    const before = seen.length;
    server.next = fakeSession({ user: 'u9' });
    await page.verifyEmailCode('a@b.co', '123456');
    await settle();
    expect(seen).toHaveLength(before);
  });
});

describe('the SDK can’t be loaded', () => {
  beforeEach(() => {
    blocked = true;
  });

  it('a token that still works is used; an expired one rejects, never null', async () => {
    const s = fakeSession({ left: 60 });
    storeSession(s);
    expect(await page.getAccessToken()).toBe(s.access_token);
    storeSession(fakeSession({ left: -5 }));
    await expect(page.getAccessToken()).rejects.toBeInstanceOf(TypeError);
    expect(await page.sessionUserId()).toBe('u1');
    await expect(page.refreshAccessToken()).rejects.toBeInstanceOf(TypeError);
    expect(authCookies()).toEqual([KEY]);
  });

  it('signing in says offline, or unavailable', async () => {
    const calls = () =>
      Promise.all([
        page.sendEmailCode('a@b.co', 'http://x.test/'),
        page.signInWithGoogle('http://x.test/'),
        page.verifyEmailCode('a@b.co', '1'),
      ]);
    const all = (reason: string) => [1, 2, 3].map(() => ({ ok: false, reason }));
    expect(await calls()).toEqual(all('unavailable'));
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(await calls()).toEqual(all('offline'));
    expect(await page.signedInUser()).toBeNull();
  });

  it('signOut still ends the session on this device', async () => {
    storeSession(fakeSession({ meta: { bio: 'x'.repeat(9000) } }));
    // What an abandoned Google sign-in leaves behind.
    for (const n of ['-code-verifier', '-flows-code-verifier', '-flow-abc_DEF-123-code-verifier'])
      document.cookie = `${KEY}${n}=v; path=/`;
    document.cookie = 'theme=dark; path=/';
    await page.signOut();
    expect(authCookies()).toEqual([]);
    expect(document.cookie).toContain('theme=dark');
  });

  it.each([
    ['one without the SDK', false],
    ['one whose SDK is running', true],
  ])('signOut tells the other tabs: %s', async (_, withSdk) => {
    blocked = false;
    storeSession(fakeSession());
    const seen = await inAnotherTab(withSdk);
    blocked = true;
    const heard: unknown[] = [];
    const wire = new BroadcastChannel(KEY);
    wire.onmessage = (e) => heard.push(e.data);
    stops.push(() => wire.close());
    await page.signOut();
    await vi.waitFor(() => expect(seen.at(-1)).toBe('none'));
    // The SDK's own message, with nothing of the session in it.
    expect(heard).toEqual([{ event: 'SIGNED_OUT', session: null }]);
  });

  it('endSessionHere: false while a session is stored, and nothing is forced', async () => {
    storeSession(fakeSession());
    expect(await page.endSessionHere()).toBe(false);
    expect(authCookies()).toEqual([KEY]);
    clearCookies();
    expect(await page.endSessionHere()).toBe(true);
  });

  it('onSessionChange says nothing it can’t know, and asks again when back online', async () => {
    storeSession(fakeSession({ left: -5 }));
    server.next = fakeSession({ n: 2 });
    const { seen } = watch();
    await settle(800);
    expect(seen).toEqual([]);
    blocked = false;
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(seen.at(-1)).toBe('u1'));
    expect(seen).not.toContain('none');
  });

  it('after both tries fail, the next caller tries afresh', async () => {
    storeSession(fakeSession({ left: -5 }));
    await expect(page.getAccessToken()).rejects.toBeInstanceOf(TypeError);
    blocked = false;
    server.next = fakeSession({ n: 2 });
    expect(await page.getAccessToken()).toBe(server.next.access_token);
  });

  it('a blip: one retry gets it', async () => {
    setTimeout(() => (blocked = false), 100);
    server.next = fakeSession();
    expect(await page.verifyEmailCode('a@b.co', '1')).toEqual({ ok: true });
  });
});

describe('the SDK’s file itself', () => {
  /** A page whose `import('./sdk')` does what `get` does. */
  const openWith = async (get: () => Promise<void>) => {
    vi.resetModules();
    vi.doMock('./sdk', async (original) => {
      await get();
      return original();
    });
    page = await import('./browser');
    sdk = await import('./loadSdk');
  };
  afterEach(() => {
    vi.doUnmock('./sdk');
  });

  it('fails to import, twice: unreachable, not signed out', async () => {
    const get = vi.fn(() => Promise.reject(new Error('ChunkLoadError')));
    await openWith(get);
    storeSession(fakeSession({ left: -5 }));
    await expect(page.getAccessToken()).rejects.toBeInstanceOf(TypeError);
    expect(get).toHaveBeenCalledTimes(2);
    expect(authCookies()).toEqual([KEY]);
  });

  it('still loading past Logout’s limit: ended here, and its late arrival changes nothing', async () => {
    let arrive = () => {};
    await openWith(() => new Promise((r) => (arrive = r)));
    vi.useFakeTimers();
    storeSession(fakeSession());
    const { seen } = watch();
    const heard: unknown[] = [];
    const wire = new BroadcastChannel(KEY);
    wire.onmessage = (e) => heard.push(e.data);
    stops.push(() => wire.close());
    const done = page.signOut();
    await settle();
    await vi.advanceTimersByTimeAsync(page.SIGN_OUT_TIMEOUT_MS - 1);
    expect(authCookies()).toEqual([KEY]);
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(authCookies()).toEqual([]);
    await settle();
    expect(heard).toEqual([{ event: 'SIGNED_OUT', session: null }]);
    expect(seen.at(-1)).toBe('none');

    arrive();
    await settle(100);
    await vi.advanceTimersByTimeAsync(100);
    expect(sdk.loadedSdk()).not.toBeNull();
    expect(authCookies()).toEqual([]);
    expect(seen.at(-1)).toBe('none');
    expect(server.refreshes).toBe(0);
  });
});

describe('sign-in switched off (guest and mock-viewer builds)', () => {
  it('answers none at once and never loads the SDK', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    await openPage();
    const { seen } = watch();
    expect(seen).toEqual(['none']);
    page.prepareSignIn();
    expect(await page.getAccessToken()).toBeNull();
    expect(await page.sessionUserId()).toBeNull();
    expect(await page.refreshAccessToken()).toBeNull();
    expect(await page.verifyEmailCode('a@b.co', '1')).toEqual({ ok: false, reason: 'unavailable' });
    expect(await page.signedInUser()).toBeNull();
    await page.signOut();
    expect(await page.endSessionHere()).toBe(true);
    await settle();
    expect(sdk.loadedSdk()).toBeNull();
  });
});
