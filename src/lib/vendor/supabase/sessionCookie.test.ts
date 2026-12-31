import { clearCookies, configureAuth, fakeSession, KEY, storeSession } from './_test/fakeAuth';

configureAuth();
const { readSessionCookie } = await import('./sessionCookie');
const set = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/`;
};
const raw = (o: unknown) => encodeURIComponent(JSON.stringify(o));

beforeEach(clearCookies);
afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('readSessionCookie', () => {
  it('no session cookie: signed out, whatever else is there', async () => {
    set('theme', 'dark');
    set('sb-other-auth-token', 'base64-e30');
    set(`${KEY}-code-verifier`, 'v');
    expect(await readSessionCookie()).toEqual({ status: 'none' });
  });

  it('reads a session, whole, chunked and in the older plain JSON', async () => {
    const small = fakeSession();
    storeSession(small);
    expect(await readSessionCookie()).toMatchObject({ accessToken: small.access_token });
    const big = fakeSession({ user: 'u2', meta: { bio: 'x'.repeat(9000) } });
    storeSession(big);
    expect(await readSessionCookie()).toMatchObject({ status: 'present', userId: 'u2' });
    clearCookies();
    set(KEY, raw(small));
    expect(await readSessionCookie()).toMatchObject({ status: 'present', userId: 'u1' });
  });

  it('an expired one is still a session, with no time left', async () => {
    storeSession(fakeSession({ left: -60 }));
    const s = await readSessionCookie();
    expect(s.status === 'present' && s.msLeft).toBeLessThan(0);
  });

  const { access_token, user, expires_at, refresh_token } = fakeSession();
  it.each([
    ['not base64url', 'base64-@@@'],
    ['cut short', 'base64-eyJhY2Nlc3NfdG9rZW4iOiJ'],
    ['not JSON', 'hello'],
    ['an encoding we do not know', 'zip-abc'],
    ['empty', ''],
    ['null', 'null'],
    ['no token', raw({ user, expires_at, refresh_token })],
    ['no refresh token', raw({ access_token, user, expires_at })],
    ['no user', raw({ access_token, expires_at, refresh_token })],
    ['no expiry', raw({ access_token, user, refresh_token })],
    ['an expiry that is not a number', raw({ access_token, user, refresh_token, expires_at: '9' })],
  ])('%s: unreadable, never signed out, nothing logged', async (_, value) => {
    const said = (['log', 'warn', 'error'] as const).map((m) => vi.spyOn(console, m));
    set(KEY, value);
    expect(await readSessionCookie()).toEqual({ status: 'unreadable' });
    said.forEach((s) => expect(s).not.toHaveBeenCalled());
  });

  it('a chunk missing at the start or in the middle: unreadable', async () => {
    for (const gone of ['.0', '.1']) {
      storeSession(fakeSession({ meta: { bio: 'x'.repeat(9000) } }));
      document.cookie = `${KEY}${gone}=; Max-Age=0; path=/`;
      expect(await readSessionCookie()).toEqual({ status: 'unreadable' });
    }
  });

  it('cookies that can’t be read at all: unreadable, not a throw', async () => {
    vi.spyOn(document, 'cookie', 'get').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(await readSessionCookie()).toEqual({ status: 'unreadable' });
  });

  it('a sign-in landing here (?code= and its verifier) is the SDK’s to finish', async () => {
    window.history.replaceState(null, '', '/?code=abc');
    expect(await readSessionCookie()).toEqual({ status: 'none' });
    set(`${KEY}-code-verifier`, 'v');
    expect(await readSessionCookie()).toEqual({ status: 'unreadable' });
  });
});
