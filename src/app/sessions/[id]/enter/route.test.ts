// @vitest-environment node
import {
  info,
  lines,
  navigate,
  replies,
  seen,
  setupEntryRouteHarness,
  type NavigateOptions,
} from '../_entry/entryRoute.harness';

const { GET } = await import('./route');

// The guards both entry routes share (CSRF, prefetch, the id, sign-in, Preview
// as user) are tested once, against both, in _entry/entryRoute.test.ts.
setupEntryRouteHarness();

const enter = (id = 'b1', o: NavigateOptions = {}) => navigate(GET, 'enter', id, o);

describe('/sessions/{id}/enter: signed out', () => {
  it('a refused token (401) does the same', async () => {
    replies.join = { status: 401, body: {} };
    expect((await enter()).to).toBe('/login?next=%2Fsessions%2Fb1');
  });
});

describe('/sessions/{id}/enter: recording the arrival', () => {
  it('sends /join as the person, then 303s to the call, uncached', async () => {
    replies.join = { status: 200, body: { joined: true, meeting_url: 'https://room.test/x' } };
    const { res, to } = await enter();
    expect(seen).toMatchObject([
      { url: 'https://be.test/api/v1/sessions/b1/join', auth: 'Bearer tok', method: 'POST' },
    ]);
    expect(res.status).toBe(303);
    expect(to).toBe('https://room.test/x');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('an unsafe or missing link is no way in, never a redirect to it', async () => {
    replies.join = { status: 200, body: { joined: true, meeting_url: 'javascript:alert(1)' } };
    expect((await enter()).to).toBe('/sessions/b1?enter=nolink');
    replies.join = { status: 200, body: { joined: true, meeting_url: 'http://room.test/x' } };
    expect((await enter()).to).toBe('/sessions/b1?enter=nolink');
    replies.join = { status: 200, body: { joined: true, meeting_url: null } };
    expect((await enter()).to).toBe('/sessions/b1?enter=nolink');
  });

  it('a 409 on /join asks the door, which lets someone back in', async () => {
    replies.join = { status: 409, body: {} };
    replies.door = { status: 200, body: { meeting_url: 'https://room.test/y' } };
    expect((await enter()).to).toBe('https://room.test/y');
    expect(seen.map((s) => s.url)).toEqual([
      'https://be.test/api/v1/sessions/b1/join',
      'https://be.test/api/v1/sessions/b1/door',
    ]);
    expect(seen[1]!.auth).toBe('Bearer tok');
  });

  it('the door with no link: nolink', async () => {
    replies.join = { status: 409, body: {} };
    replies.door = { status: 200, body: { meeting_url: null } };
    expect((await enter()).to).toBe('/sessions/b1?enter=nolink');
  });

  it('the door refusing a late first arrival: closed', async () => {
    replies.join = { status: 409, body: {} };
    replies.door = {
      status: 409,
      body: { type: 'https://api.test/problems/join-window-closed', title: 'Join window closed' },
    };
    expect((await enter()).to).toBe('/sessions/b1?enter=closed');
  });

  it('any other refusal at the door: notopen', async () => {
    replies.join = { status: 409, body: {} };
    replies.door = { status: 409, body: { type: '/problems/something-else' } };
    expect((await enter()).to).toBe('/sessions/b1?enter=notopen');
  });

  it('not found (or not theirs): the session page, which says so itself', async () => {
    replies.join = { status: 404, body: {} };
    expect((await enter()).to).toBe('/sessions/b1');
    replies.join = { status: 409, body: {} };
    replies.door = { status: 404, body: {} };
    expect((await enter()).to).toBe('/sessions/b1');
  });

  it('a 5xx, a network error or a timeout: failed', async () => {
    replies.join = { status: 503, body: {} };
    expect((await enter()).to).toBe('/sessions/b1?enter=failed');
    replies.join = new TypeError('fetch failed');
    expect((await enter()).to).toBe('/sessions/b1?enter=failed');
    replies.join = new DOMException('The operation timed out.', 'TimeoutError');
    expect((await enter()).to).toBe('/sessions/b1?enter=failed');
    replies.join = { status: 409, body: {} };
    replies.door = { status: 500, body: {} };
    expect((await enter()).to).toBe('/sessions/b1?enter=failed');
  });

  it('/join and /door share one deadline; running out of it is failed', async () => {
    const budget = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(budget.signal);
    replies.join = { status: 409, body: {} };
    // The door hangs until the shared deadline passes.
    const door = vi.fn(async (input: Request) => {
      seen.push({
        step: 'door',
        url: input.url,
        method: input.method,
        auth: null,
        secret: null,
        preview: null,
      });
      await new Promise((_, fail) =>
        input.signal.addEventListener('abort', () =>
          fail(new DOMException('The operation timed out.', 'TimeoutError')),
        ),
      );
    });
    const real = globalThis.fetch as unknown as (i: Request) => Promise<Response>;
    vi.stubGlobal('fetch', (input: Request) =>
      input.url.endsWith('/door') ? door(input) : real(input),
    );
    const pending = enter();
    await vi.waitFor(() => expect(door).toHaveBeenCalled());
    budget.abort();
    expect((await pending).to).toBe('/sessions/b1?enter=failed');
    expect(timeout).toHaveBeenCalledTimes(1);
    expect(timeout).toHaveBeenCalledWith(8000);
    timeout.mockRestore();
  });

  it('no backend configured: failed, nothing called', async () => {
    vi.stubEnv('BACKEND_URL', '');
    expect((await enter()).to).toBe('/sessions/b1?enter=failed');
    expect(seen).toHaveLength(0);
  });

  it('every redirect is a 303 and uncached', async () => {
    replies.join = { status: 503, body: {} };
    const { res } = await enter();
    expect(res.status).toBe(303);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const csrf = await enter('b1', { site: 'cross-site' });
    expect(csrf.res.headers.get('cache-control')).toBe('no-store');
  });
});

describe('/sessions/{id}/enter: the origin lock (backend #426)', () => {
  it('/join and /door carry EDGE_PROXY_SECRET when it is set', async () => {
    vi.stubEnv('EDGE_PROXY_SECRET', 'k'.repeat(64));
    replies.join = { status: 409, body: {} };
    replies.door = { status: 200, body: { meeting_url: 'https://room.test/x' } };
    expect((await enter()).to).toBe('https://room.test/x');
    expect(seen.map((s) => s.secret)).toEqual(['k'.repeat(64), 'k'.repeat(64)]);
  });

  it('no header when it is unset, and never to the in-app mock', async () => {
    replies.join = { status: 200, body: { joined: true, meeting_url: 'https://room.test/x' } };
    await enter();
    vi.stubEnv('EDGE_PROXY_SECRET', 'k'.repeat(64));
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', 'mentee');
    await enter();
    expect(seen.map((s) => s.secret)).toEqual([null, null]);
  });
});

describe('/sessions/{id}/enter: the id', () => {
  it('is encoded in every URL it builds', async () => {
    replies.join = { status: 503, body: {} };
    // A Next param arrives percent-encoded; ids are checked once decoded.
    expect((await enter('ab_C-9')).to).toBe('/sessions/ab_C-9?enter=failed');
    expect(seen[0]!.url).toBe('https://be.test/api/v1/sessions/ab_C-9/join');
  });
});

describe('/sessions/{id}/enter: mock mode (local dev, CI)', () => {
  it('calls the in-app mock on this origin, with no token needed', async () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', 'mentee');
    replies.join = { status: 200, body: { joined: true, meeting_url: 'https://room.test/m' } };
    expect((await enter('b1', { token: null })).to).toBe('https://room.test/m');
    expect(seen).toMatchObject([
      { url: 'https://app.test/api/mock/api/v1/sessions/b1/join', auth: null, method: 'POST' },
    ]);
  });

  it('the guest mock viewer is signed out', async () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', 'guest');
    expect((await enter('b1', { token: null })).to).toBe('/login?next=%2Fsessions%2Fb1');
    expect(seen).toHaveLength(0);
  });
});

describe('/sessions/{id}/enter: the installed iPhone app asks for Safari (ADR 0013)', () => {
  const safari = { query: '?open=safari' };
  const meet = (meeting_url: string) => {
    replies.join = { status: 200, body: { joined: true, meeting_url } };
  };

  it('a Google Meet link goes to Safari through x-safari-https, uncached, no referrer', async () => {
    meet('https://meet.google.com/abc-defg-hij?authuser=0');
    const { res, to } = await enter('b1', safari);
    expect(res.status).toBe(303);
    expect(to).toBe('x-safari-https://meet.google.com/abc-defg-hij?authuser=0');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
    expect(seen).toHaveLength(1);
  });

  it('without the ask, the same Meet link is the usual redirect', async () => {
    meet('https://meet.google.com/abc-defg-hij');
    expect((await enter()).to).toBe('https://meet.google.com/abc-defg-hij');
    expect((await enter('b1', { query: '?open=chrome' })).to).toBe(
      'https://meet.google.com/abc-defg-hij',
    );
  });

  it('any other host is the usual redirect: Daily, look-alikes, subdomains', async () => {
    for (const url of [
      'https://edufurther.daily.co/room',
      'https://meet.google.com.evil.test/x',
      'https://evil.meet.google.com/x',
      'https://xmeet.google.com/x',
      'https://meet.google.com:8443/x',
      'https://user:pw@meet.google.com/x',
    ]) {
      meet(url);
      const { to } = await enter('b1', safari);
      expect(to, url).not.toMatch(/^x-safari/);
    }
  });

  it('an unsafe link is still no way in, with or without the ask', async () => {
    for (const url of ['http://meet.google.com/x', 'javascript:alert(1)', 'not a url']) {
      meet(url);
      expect((await enter('b1', safari)).to, url).toBe('/sessions/b1?enter=nolink');
    }
  });

  it('nothing from the request reaches the scheme: a refusal or sign-in is unchanged', async () => {
    replies.join = { status: 409, body: { type: '/problems/join-window-closed' } };
    replies.door = { status: 409, body: {} };
    expect((await enter('b1', safari)).to).toMatch(/^\/sessions\/b1\?enter=/);
    expect((await enter('b1', { ...safari, token: null })).to).toBe('/login?next=%2Fsessions%2Fb1');
  });
});

describe('/sessions/{id}/enter: the log line (11 Dec Join incident)', () => {
  it('one line per request: into the call, with the backend status', async () => {
    replies.join = { status: 200, body: { joined: true, meeting_url: 'https://room.test/x' } };
    await enter();
    expect(lines()).toEqual([
      { evt: 'session_enter', branch: 'call', session_id: 'b1', joinStatus: 200 },
    ]);
  });

  it('back to the page: the problem, and both statuses after a 409', async () => {
    replies.join = { status: 409, body: {} };
    replies.door = { status: 200, body: { meeting_url: null } };
    await enter();
    expect(lines()).toEqual([
      {
        evt: 'session_enter',
        branch: 'page',
        problem: 'nolink',
        session_id: 'b1',
        joinStatus: 409,
        doorStatus: 200,
      },
    ]);
  });

  it('a network error: failed, with no status', async () => {
    replies.join = new TypeError('fetch failed');
    await enter();
    expect(lines()).toEqual([
      { evt: 'session_enter', branch: 'page', problem: 'failed', session_id: 'b1' },
    ]);
  });

  it('sign-in, a refusal and a prefetch each log their branch', async () => {
    await enter('b1', { token: null });
    await enter('b1', { site: 'cross-site' });
    await enter('b1', { extra: { 'sec-purpose': 'prefetch' } });
    await enter('a.b');
    expect(lines()).toEqual([
      { evt: 'session_enter', branch: 'login', session_id: 'b1' },
      { evt: 'session_enter', branch: 'refused', session_id: 'b1' },
      { evt: 'session_enter', branch: 'prefetch', session_id: 'b1' },
      // An id that fails the check is never written to the log.
      { evt: 'session_enter', branch: 'refused' },
    ]);
  });

  it('never carries the call link, the token or a header', async () => {
    vi.stubEnv('EDGE_PROXY_SECRET', 'k'.repeat(64));
    const link = 'https://edufurther.daily.co/room?t=secret-meeting-token';
    replies.join = { status: 409, body: {} };
    replies.door = { status: 200, body: { meeting_url: link } };
    expect((await enter('b1', { token: 'access-tok-123', query: '?open=safari' })).to).toBe(link);
    const logged = info.mock.calls.flat().map(String).join('\n');
    expect(info).toHaveBeenCalledTimes(1);
    for (const secret of [
      'daily.co',
      'secret-meeting-token',
      'access-tok-123',
      'Bearer',
      'k'.repeat(64),
      'http',
      'same-origin',
    ]) {
      expect(logged).not.toContain(secret);
    }
  });
});

describe('/sessions/{id}/enter: the call inside our page (ADR 0016)', () => {
  const DAILY = 'https://edufurther.daily.co/room-b1?t=secret-meeting-token';
  const MEET = 'https://meet.google.com/abc-defg-hij';

  it('flag on: a Daily room goes to our call page, after /join recorded the arrival', async () => {
    vi.stubEnv('NEXT_PUBLIC_DAILY_EMBED_LIVE', 'true');
    replies.join = { status: 200, body: { joined: true, meeting_url: DAILY } };
    const { res, to } = await enter();
    expect(seen.map((s) => s.url)).toEqual(['https://be.test/api/v1/sessions/b1/join']);
    expect(res.status).toBe(303);
    expect(to).toBe('/sessions/b1/call');
    // The room link isn't passed on: the call page asks for its own token.
    expect(res.headers.get('location')).not.toContain('daily.co');
  });

  it('flag on: a Rejoin through the door goes there too', async () => {
    vi.stubEnv('NEXT_PUBLIC_DAILY_EMBED_LIVE', 'true');
    replies.join = { status: 409, body: {} };
    replies.door = { status: 200, body: { meeting_url: DAILY } };
    expect((await enter()).to).toBe('/sessions/b1/call');
  });

  it('flag on: Google Meet and look-alike hosts go to the call link as before', async () => {
    vi.stubEnv('NEXT_PUBLIC_DAILY_EMBED_LIVE', 'true');
    replies.join = { status: 200, body: { joined: true, meeting_url: MEET } };
    expect((await enter()).to).toBe(MEET);
    const lookAlike = 'https://edufurther.daily.co.evil.test/room';
    replies.join = { status: 200, body: { joined: true, meeting_url: lookAlike } };
    expect((await enter()).to).toBe(lookAlike);
  });

  it('flag off (the default): a Daily room is a redirect to Daily, as before', async () => {
    replies.join = { status: 200, body: { joined: true, meeting_url: DAILY } };
    expect((await enter()).to).toBe(DAILY);
    vi.stubEnv('NEXT_PUBLIC_DAILY_EMBED_LIVE', 'false');
    expect((await enter()).to).toBe(DAILY);
  });
});
