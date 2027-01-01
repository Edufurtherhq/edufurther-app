import { createBrowserClient } from '@supabase/ssr';
import {
  authCookies,
  clearCookies,
  configureAuth,
  fakeServer,
  fakeSession,
  KEY,
  URL_,
} from './_test/fakeAuth';

/**
 * The real @supabase/ssr writes the session; the light reader reads it back.
 * If this fails after an upgrade, the package changed its cookie: fix
 * sessionCookie.ts (and REFRESH_MARGIN_MS in browser.ts) before shipping it.
 */
configureAuth();
const { COOKIE_OPTIONS } = await import('./config');
const { readSessionCookie, sessionKeyName } = await import('./sessionCookie');

const realClient = () =>
  createBrowserClient(URL_, 'anon', { cookieOptions: COOKIE_OPTIONS, isSingleton: false });

describe('the cookie @supabase/ssr writes', () => {
  let sb: ReturnType<typeof realClient>;
  let server: ReturnType<typeof fakeServer>;
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {}); // several clients in one page
    clearCookies();
    server = fakeServer();
    sb = realClient();
  });
  afterEach(async () => {
    await sb.auth.dispose();
    vi.restoreAllMocks();
  });
  const signIn = async (left: number, meta: object = {}) => {
    server.next = fakeSession({ left, meta });
    const { error } = await sb.auth.verifyOtp({ email: 'a@b.co', token: '1', type: 'email' });
    expect(error).toBeNull();
    return server.next;
  };

  it('is named as the reader expects', () => {
    expect((sb.auth as unknown as { storageKey: string }).storageKey).toBe(sessionKeyName());
  });

  it.each([
    ['small', { full_name: 'Ọlá Zoë 李雷 🎓' }],
    ['chunked', { full_name: 'Ọlá Zoë 李雷 🎓', bio: 'é🎓李'.repeat(900) }],
  ])('%s, with non-ASCII metadata: the same token, user and expiry', async (size, meta) => {
    const s = await signIn(3600, meta);
    expect(authCookies()).toEqual(
      size === 'small' ? [KEY] : expect.arrayContaining([`${KEY}.0`, `${KEY}.1`, `${KEY}.2`]),
    );
    expect(document.cookie).toContain('=base64-');
    const read = await readSessionCookie();
    expect(read).toMatchObject({
      status: 'present',
      accessToken: s.access_token,
      userId: s.user.id,
    });
    const left = read.status === 'present' ? read.msLeft : 0;
    expect(Math.abs(left - (s.expires_at * 1000 - Date.now()))).toBeLessThan(1000);
  });

  it('is gone after its sign-out', async () => {
    await signIn(3600, { bio: 'x'.repeat(9000) });
    await sb.auth.signOut({ scope: 'local' });
    expect(await readSessionCookie()).toEqual({ status: 'none' });
  });

  it('the SDK refreshes with under 90 s left, and not above: the margin the reader keeps to', async () => {
    const now = await signIn(95);
    expect((await sb.auth.getSession()).data.session?.access_token).toBe(now.access_token);
    expect(server.refreshes).toBe(0);
    await signIn(85);
    server.next = fakeSession({ n: 2 });
    expect((await sb.auth.getSession()).data.session?.access_token).toBe(server.next.access_token);
    expect(server.refreshes).toBe(1);
  });
});
