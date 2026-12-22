import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { h, member } from '@/app/_shell/help/help.harness';
import { formatShortDate } from '@/lib/utils/format';
import { FeatureRequestsScreen } from './FeatureRequestsScreen';
import { RequestDetailScreen } from './RequestDetailScreen';
import { REQUESTS, detail, request } from './requests.fixtures';

vi.mock('@/app/_shell/useAppShell', async () =>
  (await import('@/app/_shell/help/help.harness')).mocks.appShell(),
);
vi.mock('@/lib/analytics/track', async () =>
  (await import('@/app/_shell/help/help.harness')).mocks.track(),
);

/** The /api/help routes, faked at fetch: what each answers, and what was sent. */
type Route = (init: RequestInit | undefined, url: URL) => [number, unknown];
let routes: Record<string, Route>;
const sent: { method: string; path: string; body: unknown }[] = [];

function serve(input: RequestInfo | URL, init?: RequestInit) {
  const url = new URL(String(input), 'http://app.test');
  const method = init?.method ?? 'GET';
  if (method !== 'GET')
    sent.push({
      method,
      path: url.pathname,
      body: init?.body ? JSON.parse(String(init.body)) : null,
    });
  const route = routes[`${method} ${url.pathname}`];
  const [status, body] = route ? route(init, url) : [404, {}];
  return Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }),
  );
}

let qc: QueryClient;
function renderScreen(startWithForm = false) {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return render(<FeatureRequestsScreen startWithForm={startWithForm} />, { wrapper });
}

beforeEach(() => {
  h.viewer = member(false);
  h.tracked = [];
  sent.length = 0;
  routes = {
    'GET /api/help/requests': (_i, url) => [
      200,
      {
        sort: url.searchParams.get('sort'),
        requests: url.searchParams.get('sort') === 'new' ? [...REQUESTS].reverse() : REQUESTS,
      },
    ],
    'GET /api/help/requests/votes': () => [200, { keys: [] }],
    'GET /api/help/requests/similar': () => [200, { query: 'x', requests: [REQUESTS[1]] }],
  };
  vi.stubGlobal('fetch', vi.fn(serve));
});
afterEach(() => vi.unstubAllGlobals());

describe('FeatureRequestsScreen (/help/requests)', () => {
  it('a guest is asked to log in; nothing is fetched', () => {
    h.viewer = { kind: 'guest' } as never;
    renderScreen();
    expect(screen.getByRole('link', { name: 'Log in' })).toBeVisible();
    expect(fetch).not.toHaveBeenCalledWith(
      expect.stringContaining('/api/help/requests/votes'),
      expect.anything(),
    );
  });

  it('the viewer’s role’s requests: the list is asked for with it', async () => {
    renderScreen();
    await screen.findByRole('link', { name: /Remind me by WhatsApp/ });
    expect(fetch).toHaveBeenCalledWith(
      '/api/help/requests?sort=top&role=mentee',
      expect.anything(),
    );
  });

  it('the board, then the footer to the other Help pages', async () => {
    renderScreen();
    expect(screen.getByRole('heading', { level: 1, name: 'Feature requests' })).toBeVisible();
    expect(await screen.findByRole('link', { name: /Remind me by WhatsApp/ })).toBeVisible();
    expect(screen.getByRole('navigation', { name: /help/i })).toBeVisible();
  });

  it('a failed list: the error, not the empty state', async () => {
    routes['GET /api/help/requests'] = () => [503, {}];
    renderScreen();
    expect(
      // After the one retry (a second, by default).
      await screen.findByRole(
        'heading',
        { name: 'We couldn’t load feature requests' },
        { timeout: 3000 },
      ),
    ).toBeVisible();
    expect(screen.queryByText('No requests yet')).toBeNull();
  });

  it('a failed background refetch keeps the list', async () => {
    renderScreen();
    await screen.findByRole('link', { name: /Remind me by WhatsApp/ });
    routes['GET /api/help/requests'] = () => [503, {}];
    await act(() => qc.refetchQueries());
    expect(
      qc
        .getQueryCache()
        .getAll()
        .some((q) => q.state.status === 'error'),
    ).toBe(true);
    expect(screen.getByRole('link', { name: /Remind me by WhatsApp/ })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'We couldn’t load feature requests' })).toBeNull();
  });

  it('a vote counts at once; refused, it goes back and says so', async () => {
    routes['PUT /api/help/requests/dark-mode/vote'] = () => [503, {}];
    renderScreen();
    const vote = await screen.findByRole('button', { name: 'Vote for Dark mode. 9 votes' });
    await userEvent.click(vote);
    expect(await screen.findByText('We couldn’t save your vote. Try again.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Vote for Dark mode. 9 votes' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('a vote that lands is tracked with where it came from', async () => {
    // The server as it stands after the vote: the lists are read again once it settles.
    routes['PUT /api/help/requests/dark-mode/vote'] = () => {
      const after = REQUESTS.map((x) => (x.key === 'dark-mode' ? { ...x, votes: x.votes + 1 } : x));
      routes['GET /api/help/requests'] = (_i, url) => [
        200,
        { sort: url.searchParams.get('sort'), requests: after },
      ];
      routes['GET /api/help/requests/votes'] = () => [200, { keys: ['dark-mode'] }];
      return [200, { key: 'dark-mode', voted: true }];
    };
    renderScreen();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Vote for Dark mode. 9 votes' }),
    );
    await waitFor(() =>
      expect(h.tracked).toContainEqual(['feature_request_voted', { voted: true, source: 'list' }]),
    );
    expect(
      screen.getByRole('button', { name: 'Remove your vote for Dark mode. 10 votes' }),
    ).toBeVisible();
  });

  it('arrived by ?new=1: the form is open; closed, the URL loses it', async () => {
    window.history.replaceState(null, '', '/help/requests?new=1');
    renderScreen(true);
    const dialog = await screen.findByRole('dialog', { name: 'Request a feature' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(window.location.search).toBe('');
  });

  it('Request a feature: similar ones while typing, then sent → Newest, with the thanks', async () => {
    routes['POST /api/help/requests'] = () => [
      201,
      {
        ...request({ key: 'new-one', title: 'Reminders by SMS', votes: 1 }),
        pending: false,
        voted: true,
      },
    ];
    renderScreen();
    await screen.findByRole('link', { name: /Remind me by WhatsApp/ });
    await userEvent.click(screen.getAllByRole('button', { name: 'Request a feature' })[0]!);
    const dialog = screen.getByRole('dialog', { name: 'Request a feature' });
    await userEvent.type(
      within(dialog).getByRole('textbox', { name: 'What would you like?' }),
      'Reminders by SMS',
    );
    expect(
      await within(dialog).findByRole('button', { name: 'Vote: Dark mode' }, { timeout: 2000 }),
    ).toBeVisible();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send request' }));
    expect(await screen.findByText('Thanks. Your request is on the board.')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(sent).toContainEqual({
      method: 'POST',
      path: '/api/help/requests',
      body: { title: 'Reminders by SMS', details: '', type: 'New feature', area: 'App' },
    });
    expect(screen.getByRole('radio', { name: 'Newest' })).toBeChecked();
    expect(h.tracked).toContainEqual([
      'feature_request_submitted',
      { has_details: false, similar_shown: 1, type: 'New feature', area: 'App' },
    ]);
  });

  it('over today’s limit: the form stays, and says try tomorrow', async () => {
    routes['POST /api/help/requests'] = () => [429, {}];
    renderScreen();
    await screen.findByRole('link', { name: /Remind me by WhatsApp/ });
    await userEvent.click(screen.getAllByRole('button', { name: 'Request a feature' })[0]!);
    await userEvent.type(screen.getByRole('textbox', { name: 'What would you like?' }), 'Dark');
    await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
    expect(
      await screen.findByText('You’ve reached today’s limit. Try again tomorrow.'),
    ).toBeVisible();
    expect(screen.getByRole('dialog')).toBeVisible();
  });
});

describe('RequestDetailScreen (/help/requests/[key])', () => {
  it('dates read in the profile’s time zone, not the device’s', async () => {
    // 11:00 UTC is already the next day in Kiritimati (UTC+14), and still the
    // same day on any device from UTC−11 to UTC+12 (CI, and here).
    expect(formatShortDate('2026-11-02T11:00:00Z')).toBe('Nov 2');
    h.viewer = { ...member(false), timeZone: 'Pacific/Kiritimati' } as never;
    const d = detail();
    routes['GET /api/help/requests/aB1'] = () => [
      200,
      {
        ...d,
        request: { ...d.request, key: 'aB1', createdAt: '2026-11-02T11:00:00Z' },
        comments: [{ ...d.comments[0]!, createdAt: '2026-11-03T11:00:00Z' }],
      },
    ];
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <RequestDetailScreen requestKey="aB1" />
      </QueryClientProvider>,
    );
    expect(await screen.findByText(/Requested Nov 3/)).toBeVisible();
    expect(screen.getByText('Nov 4', { selector: 'time' })).toBeVisible();
  });

  function renderDetail() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <RequestDetailScreen requestKey="aB1" />
      </QueryClientProvider>,
    );
    return client;
  }
  const detailRoute = () => {
    const d = detail();
    routes['GET /api/help/requests/aB1'] = () => [
      200,
      { ...d, request: { ...d.request, key: 'aB1' } },
    ];
    return d.request.title;
  };

  it('a failed background refetch keeps the request on screen', async () => {
    const title = detailRoute();
    const client = renderDetail();
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeVisible();
    routes['GET /api/help/requests/aB1'] = () => [503, {}];
    await act(() => client.refetchQueries());
    expect(
      client
        .getQueryCache()
        .getAll()
        .some((q) => q.state.status === 'error'),
    ).toBe(true);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible();
  });

  it('a request removed since it loaded is missing, not the old copy', async () => {
    const title = detailRoute();
    const client = renderDetail();
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeVisible();
    routes['GET /api/help/requests/aB1'] = () => [404, {}];
    await act(() => client.refetchQueries());
    await waitFor(() =>
      expect(screen.queryByRole('heading', { level: 1, name: title })).toBeNull(),
    );
  });
});
