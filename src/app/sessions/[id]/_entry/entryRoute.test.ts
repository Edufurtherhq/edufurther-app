// @vitest-environment node
import { GET as enterGET } from '../enter/route';
import { GET as meetGET } from '../meet/route';
import { lines, navigate, replies, seen, setupEntryRouteHarness } from './entryRoute.harness';

setupEntryRouteHarness();

// Both entry routes share entryRoute's guards: tested once, against each.
describe.each([
  ['enter', enterGET, 'join', 'session_enter'],
  ['meet', meetGET, 'move', 'session_move'],
] as const)('/sessions/{id}/%s: the guards (entryRoute)', (path, GET, first, evt) => {
  const go = (id?: string, o?: Parameters<typeof navigate>[3]) => navigate(GET, path, id, o);

  it('a cross-site or same-site navigation records nothing and goes to the session page', async () => {
    for (const site of ['cross-site', 'same-site']) {
      const { res, to } = await go('b1', { site });
      expect(res.status).toBe(303);
      expect(to).toBe('/sessions/b1');
    }
    expect(seen).toHaveLength(0);
  });

  it('same-origin, typed (none) and a browser that sends no header all go through', async () => {
    replies[first] = { status: 404, body: {} };
    for (const site of ['same-origin', 'none', null]) await go('b1', { site });
    expect(seen.map((s) => s.step)).toEqual([first, first, first]);
  });

  it('a prefetch or prerender records nothing and goes to the session page', async () => {
    for (const extra of <Record<string, string>[]>[
      { 'sec-purpose': 'prefetch' },
      { 'sec-purpose': 'prefetch;prerender' },
      { purpose: 'prefetch' },
    ]) {
      const { res, to } = await go('b1', { extra });
      expect(res.status).toBe(303);
      expect(to).toBe('/sessions/b1');
    }
    expect(seen).toHaveLength(0);
  });

  it('signed out: sign in, back to the session page, and nothing sent', async () => {
    expect((await go('b1', { token: null })).to).toBe('/login?next=%2Fsessions%2Fb1');
    expect(seen).toHaveLength(0);
  });

  it('anything but a plain id is refused before any call: to Bookings, and never logged', async () => {
    for (const id of ['a.b', '..', 'a%2Fb', 'a%20b', '%E0%A4%A', 'x'.repeat(129)]) {
      const { res, to } = await go(id);
      expect(res.status, id).toBe(303);
      expect(to, id).toBe('/bookings');
    }
    expect(seen).toHaveLength(0);
    expect(lines()[0]).toEqual({ evt, branch: 'refused' });
  });

  it('Preview as user: never sent as the previewed person, so the admin is refused (404)', async () => {
    // An admin's preview lives in their tab (sessionStorage); a navigation
    // carries only their own token, and the backend answers a stranger 404.
    replies[first] = { status: 404, body: {} };
    expect((await go('b1', { extra: { 'x-ef-preview': 'pv-1' } })).to).toBe('/sessions/b1');
    expect(seen).toMatchObject([{ step: first, auth: 'Bearer tok', preview: null }]);
  });

  it('every answer is a 303 nothing may cache, with no referrer', async () => {
    replies[first] = { status: 404, body: {} };
    const { res } = await go();
    expect(res.status).toBe(303);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
  });
});
