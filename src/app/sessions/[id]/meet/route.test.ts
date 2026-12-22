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
const { ENTER_TIMEOUT_MS } = await import('@/lib/api/data/sessionEnter');

// Its guards are /enter's (entryRoute): tested once, in _entry/entryRoute.test.ts.
setupEntryRouteHarness();

const move = (id = 'b1', o: NavigateOptions = {}) => navigate(GET, 'meet', id, o);
const MEET = 'https://meet.google.com/abc-defg-hij';

describe('/sessions/{id}/meet: the move', () => {
  it('moves, then sends /join as the person, then 303s to the Meet, uncached', async () => {
    replies.move = { status: 200, body: { meeting_url: MEET } };
    replies.join = { status: 200, body: { joined: true, meeting_url: MEET } };
    const { res, to } = await move();
    expect(seen.map((s) => s.step)).toEqual(['move', 'join']);
    expect(seen.every((s) => s.auth === 'Bearer tok')).toBe(true);
    expect(res.status).toBe(303);
    expect(to).toBe(MEET);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
  });

  it('/join with no link, or failing: the move’s own way in', async () => {
    replies.move = { status: 200, body: { meeting_url: MEET } };
    replies.join = { status: 200, body: { joined: true, meeting_url: null } };
    expect((await move()).to).toBe(MEET);
    replies.join = { status: 503, body: {} };
    expect((await move()).to).toBe(MEET);
  });

  it('/join cut off (timeout or network) after the move: the Meet still opens', async () => {
    replies.move = { status: 200, body: { meeting_url: MEET } };
    replies.join = new TypeError('fetch failed');
    const { res, to } = await move();
    expect(res.status).toBe(303);
    expect(to).toBe(MEET);
    expect(lines()).toEqual([
      { evt: 'session_move', branch: 'call', session_id: 'b1', moveStatus: 200 },
    ]);
  });

  it('/join gets its own deadline: the move’s slow Calendar write doesn’t use up its time', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    replies.move = { status: 200, body: { meeting_url: MEET } };
    replies.join = { status: 200, body: { joined: true, meeting_url: MEET } };
    await move();
    // One leg for the move, a fresh one for /join.
    expect(timeout).toHaveBeenCalledTimes(2);
    expect(timeout).toHaveBeenNthCalledWith(2, ENTER_TIMEOUT_MS);
    timeout.mockRestore();
  });

  it('only ever redirects to a Google Meet: any other link is a failed move', async () => {
    const elsewhere = [
      'https://example.com/x',
      'https://meet.google.com.evil.test/x',
      'https://meet.google.com:444/x',
    ];
    for (const url of elsewhere) {
      replies.move = { status: 200, body: { meeting_url: url } };
      replies.join = { status: 200, body: { joined: true, meeting_url: url } };
      expect((await move()).to, url).toBe('/sessions/b1?enter=movefailed');
    }
    // Not even a safe link (safeMeetingUrl): read as none at all, as Join reads it.
    for (const url of ['https://u:p@meet.google.com/x', 'http://meet.google.com/x']) {
      replies.move = { status: 200, body: { meeting_url: url } };
      replies.join = { status: 200, body: { joined: true, meeting_url: url } };
      expect((await move()).to, url).toBe('/sessions/b1?enter=nolink');
    }
    // /join's link elsewhere, the move's a Meet: the move's.
    replies.move = { status: 200, body: { meeting_url: MEET } };
    replies.join = { status: 200, body: { joined: true, meeting_url: 'https://example.com/x' } };
    expect((await move()).to).toBe(MEET);
  });

  it('/join as Join reads it otherwise: a refused token signs in, not theirs goes back', async () => {
    replies.move = { status: 200, body: { meeting_url: MEET } };
    replies.join = { status: 401, body: {} };
    expect((await move()).to).toBe('/login?next=%2Fsessions%2Fb1');
    replies.join = { status: 404, body: {} };
    expect((await move()).to).toBe('/sessions/b1');
  });

  it('logs the steps’ statuses, never the link or the token', async () => {
    replies.move = { status: 200, body: { meeting_url: MEET } };
    replies.join = { status: 200, body: { joined: true, meeting_url: MEET } };
    await move();
    expect(lines()).toEqual([
      { evt: 'session_move', branch: 'call', session_id: 'b1', moveStatus: 200, joinStatus: 200 },
    ]);
    expect(JSON.stringify(info.mock.calls)).not.toContain(MEET);
    expect(JSON.stringify(info.mock.calls)).not.toContain('tok');
  });
});

describe('/sessions/{id}/meet: refused', () => {
  it.each([
    [{ type: '/problems/no-entry-trouble' }, 'nomove'],
    [{ type: '/problems/no-meet-fallback' }, 'nomeet'],
    [{ type: '/problems/join-window-closed' }, 'closed'],
  ])('a 409 %o goes back to the page with ?enter=%s, and sends no /join', async (body, code) => {
    replies.move = { status: 409, body };
    const { res, to } = await move();
    expect(res.status).toBe(303);
    expect(to).toBe(`/sessions/b1?enter=${code}`);
    expect(seen.map((s) => s.step)).toEqual(['move']);
  });

  it('Google failing (502, 503): movefailed, safe to try again', async () => {
    replies.move = { status: 502, body: {} };
    expect((await move()).to).toBe('/sessions/b1?enter=movefailed');
    replies.move = { status: 503, body: {} };
    expect((await move()).to).toBe('/sessions/b1?enter=movefailed');
  });

  it('cut off before the move answered: moveunknown, as it may have moved', async () => {
    replies.move = new TypeError('fetch failed');
    expect((await move()).to).toBe('/sessions/b1?enter=moveunknown');
    expect(seen.map((s) => s.step)).toEqual(['move']);
  });

  it('moved, then /join cut off: back to the page, which shows Join on Google Meet', async () => {
    replies.move = { status: 200, body: { meeting_url: null } };
    replies.join = new TypeError('fetch failed');
    expect((await move()).to).toBe('/sessions/b1?enter=failed');
  });

  it('not theirs (404) goes back to the page with nothing to say', async () => {
    replies.move = { status: 404, body: {} };
    expect((await move()).to).toBe('/sessions/b1');
  });

  it('a refused token goes to sign in', async () => {
    replies.move = { status: 401, body: {} };
    expect((await move()).to).toBe('/login?next=%2Fsessions%2Fb1');
  });
});
