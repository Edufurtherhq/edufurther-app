import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Viewer } from '@/types/mentor';
import { admin, renderScreen, res } from '../../_test/adminHarness';

const h = vi.hoisted(() => ({
  viewer: null as Viewer | null,
  GET: vi.fn(),
  params: new URLSearchParams(),
}));
vi.mock('next/navigation', () => ({
  useSearchParams: () => h.params,
  usePathname: () => '/admin/sessions',
}));
const nav = vi.hoisted(() => ({ replaceQuery: vi.fn(), pushQuery: vi.fn() }));
vi.mock('@/lib/utils/replaceQuery', () => nav);
vi.mock('@/lib/api/data/http', () => ({ api: { GET: (...a: unknown[]) => h.GET(...a) } }));
vi.mock('@/lib/api/data/viewer', () => ({ useViewer: () => h.viewer }));

const store = await import('@/lib/api/mock/adminSessions');
const { AdminSessionsScreen } = await import('./AdminSessionsScreen');

type Init = { params?: { query?: Record<string, unknown>; path?: { session_id?: string } } };
const toParams = (q: Record<string, unknown> = {}) =>
  new URLSearchParams(
    Object.entries(q).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]])),
  );
const LIST = '/api/v1/admin/sessions';
const SUMMARY = '/api/v1/admin/sessions/summary';
const DETAIL = '/api/v1/admin/sessions/{session_id}';

/** GET answered from the mock store; a test overrides one path. */
function serve(overrides: Record<string, (init: Init) => unknown> = {}) {
  h.GET.mockImplementation(async (path: string, init: Init = {}) => {
    if (overrides[path]) return overrides[path]!(init);
    const q = toParams(init.params?.query);
    if (path === SUMMARY) return res(store.mockSessionsSummary(q));
    if (path === LIST)
      return res(store.mockSessionsPage(q) ?? {}, store.mockSessionsPage(q) ? 200 : 422);
    if (path === DETAIL) {
      const d = store.mockSessionDetail(init.params?.path?.session_id ?? '');
      return d ? res(d) : res({}, 404);
    }
    return res(null, 404);
  });
}
const listCalls = () =>
  h.GET.mock.calls.filter((c) => c[0] === LIST).map((c) => (c[1] as Init).params!.query!);

beforeEach(() => {
  h.viewer = admin();
  h.params = new URLSearchParams();
  h.GET.mockReset();
  nav.replaceQuery.mockReset();
  nav.pushQuery.mockReset();
  serve();
});

const table = () => screen.findByRole('table', { name: 'Sessions' });

describe('AdminSessionsScreen: the four states', () => {
  it('loading: the table skeleton, named', () => {
    serve({ [LIST]: () => new Promise(() => {}), [SUMMARY]: () => new Promise(() => {}) });
    renderScreen(<AdminSessionsScreen />);
    expect(screen.getByText('Loading sessions')).toBeInTheDocument();
    expect(screen.getByText('Loading session counts')).toBeInTheDocument();
  });

  it('error: said with Try again, which loads the list', async () => {
    let fail = true;
    serve({
      [LIST]: (init) =>
        fail ? res({}, 500) : res(store.mockSessionsPage(toParams(init.params?.query))),
    });
    renderScreen(<AdminSessionsScreen />);
    // A 5xx is asked once more (retryOnce) before the error shows.
    expect(
      await screen.findByText('We couldn’t load sessions', {}, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    fail = false;
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));
    expect(await table()).toBeInTheDocument();
  });

  it('empty: no sessions at all', async () => {
    serve({ [LIST]: () => res({ data: [], next_cursor: null }) });
    renderScreen(<AdminSessionsScreen />);
    expect(await screen.findByText('No sessions yet')).toBeInTheDocument();
  });

  it('no match: a search that finds nothing, then a whole ID that finds nothing', async () => {
    const user = userEvent.setup();
    renderScreen(<AdminSessionsScreen />);
    await table();
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'nobody at all');
    expect(await screen.findByText('No sessions match these filters')).toBeInTheDocument();
    await user.clear(screen.getByRole('searchbox', { name: 'Search' }));
    await user.type(
      screen.getByRole('searchbox', { name: 'Search' }),
      'c1a5e000-0000-4000-8000-999999999999',
    );
    expect(await screen.findByText('No session has this ID')).toBeInTheDocument();
  });

  it('content: the first 25 rows, the tiles’ counts and notes, and Show more for the rest', async () => {
    const user = userEvent.setup();
    renderScreen(<AdminSessionsScreen />);
    const t = await table();
    expect(within(t).getAllByRole('row')).toHaveLength(26);
    expect(
      await screen.findByRole('button', { name: /^Awaiting approval: 5\. 2 expire within 2 h$/ }),
    ).toBeInTheDocument();
    expect(screen.getByText('Showing 25 of 40')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show 15 more' }));
    await waitFor(() => expect(within(t).getAllByRole('row')).toHaveLength(41));
    expect(listCalls()[1]).toMatchObject({ cursor: 'newest_booking.25', limit: 25 });
    expect(screen.queryByRole('button', { name: /more/ })).toBeNull();
  });
});

describe('AdminSessionsScreen: the tiles', () => {
  it('Awaiting approval filters the list, oldest deadline first; pressed again it clears', async () => {
    const user = userEvent.setup();
    renderScreen(<AdminSessionsScreen />);
    await table();
    const tile = await screen.findByRole('button', { name: /^Awaiting approval/ });
    await user.click(tile);
    await waitFor(() =>
      expect(listCalls().at(-1)).toMatchObject({
        status: 'pending_mentor_approval',
        sort: 'waiting_longest',
        cursor: undefined,
      }),
    );
    expect(tile).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(screen.getByText('5 sessions')).toBeInTheDocument());
    await user.click(tile);
    await waitFor(() =>
      expect(listCalls().at(-1)).toMatchObject({ status: undefined, sort: 'newest_booking' }),
    );
    expect(tile).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('AdminSessionsScreen: ?session=', () => {
  it('a row opens its drawer by the address', async () => {
    const user = userEvent.setup();
    renderScreen(<AdminSessionsScreen />);
    const t = await table();
    await user.click(within(t).getAllByRole('button', { name: /^Open / })[0]!);
    expect(nav.pushQuery).toHaveBeenCalledWith(
      expect.stringMatching(/^\/admin\/sessions\?session=[0-9a-f]{8}-/),
    );
  });

  it('a link opens that session’s drawer; closing drops the param', async () => {
    const id = store.mockSessionId(13);
    h.params = new URLSearchParams(`session=${id}`);
    const user = userEvent.setup();
    renderScreen(<AdminSessionsScreen />);
    const drawer = await screen.findByRole('dialog');
    expect(await within(drawer).findByRole('list', { name: 'What happened' })).toBeInTheDocument();
    expect(within(drawer).getByText(id)).toBeInTheDocument();
    await user.click(within(drawer).getByRole('button', { name: 'Close' }));
    expect(nav.replaceQuery).toHaveBeenCalledWith('/admin/sessions');
  });

  it('a link to an older session in a move chain opens the chain’s latest', async () => {
    h.params = new URLSearchParams(`session=${store.MOVED_FROM_ID}`);
    renderScreen(<AdminSessionsScreen />);
    const drawer = await screen.findByRole('dialog');
    expect(await within(drawer).findByText(store.MOVED_TO_ID)).toBeInTheDocument();
    expect(within(drawer).getByRole('list', { name: 'What happened' })).toBeInTheDocument();
  });

  it('a link to no session: a toast over the list, no drawer, the param dropped', async () => {
    h.params = new URLSearchParams('session=c1a5e000-0000-4000-8000-999999999999');
    renderScreen(<AdminSessionsScreen />);
    expect(
      await screen.findByText('No session has that ID. Find it in the list.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(nav.replaceQuery).toHaveBeenCalledWith('/admin/sessions');
  });

  it('a link that isn’t an id is never fetched', async () => {
    h.params = new URLSearchParams('session=nope');
    renderScreen(<AdminSessionsScreen />);
    expect(
      await screen.findByText('No session has that ID. Find it in the list.'),
    ).toBeInTheDocument();
    expect(h.GET.mock.calls.some((c) => c[0] === DETAIL)).toBe(false);
  });

  it('opened from a row, a detail the server no longer has says so in the drawer', async () => {
    const id = store.mockSessionId(1);
    h.params = new URLSearchParams(`session=${id}`);
    serve({ [DETAIL]: () => res({}, 404) });
    renderScreen(<AdminSessionsScreen />);
    await table();
    const drawer = await screen.findByRole('dialog');
    expect(await within(drawer).findByText('No session has this ID')).toBeInTheDocument();
    expect(within(drawer).queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});
