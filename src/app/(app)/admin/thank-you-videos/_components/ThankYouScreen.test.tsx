import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { components } from '@/lib/api/generated/schema';

type WireAdminThankYouVideo = components['schemas']['AdminThankYouVideoRead'];
import { admin, renderScreen, res } from '../../_test/adminHarness';

// The address moves with pushQuery/replaceQuery and Back, and the screen
// follows it, as Next does for its patched history (replaceQuery.ts).
const h = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  track: vi.fn(),
  path: '/admin/thank-you-videos',
  stack: [] as string[],
  listeners: new Set<() => void>(),
}));
const go = (path: string) => {
  h.path = path;
  h.listeners.forEach((fn) => fn());
};
vi.mock('next/navigation', async () => {
  const { useSyncExternalStore } = await import('react');
  const subscribe = (fn: () => void) => {
    h.listeners.add(fn);
    return () => h.listeners.delete(fn);
  };
  return { usePathname: () => useSyncExternalStore(subscribe, () => h.path) };
});
const pushQuery = vi.fn((url: string) => {
  h.stack.push(h.path);
  go(url);
});
const replaceQuery = vi.fn((url: string) => go(url));
vi.mock('@/lib/utils/replaceQuery', () => ({
  pushQuery: (u: string) => pushQuery(u),
  replaceQuery: (u: string) => replaceQuery(u),
}));
vi.mock('@/lib/api/data/http', () => ({ api: { GET: h.GET, POST: h.POST } }));
vi.mock('@/lib/api/data/viewer', () => ({ useViewer: () => admin() }));
vi.mock('@/lib/analytics/track', () => ({ track: h.track, identify: h.track }));
// The host's player stands in as a frame that can fail on cue.
vi.mock('@/lib/vendor/mux/VideoPlayer', () => ({
  VideoPlayer: (p: { playbackId: string; token: string; onError: () => void }) => (
    <div data-testid="player" data-id={p.playbackId} data-token={p.token}>
      <button type="button" onClick={p.onError}>
        Break the player
      </button>
    </div>
  ),
}));

const { ThankYouScreen, videoIdFrom } = await import('./ThankYouScreen');

/** Invite ids are UUIDs; the address opens nothing else. */
const V = (n: number) => `0a1b2c3d-0000-4000-8000-00000000000${n}`;

const TOKEN = 'eyJ.secret-playback-token';
const wire = (over: Partial<WireAdminThankYouVideo>): WireAdminThankYouVideo => ({
  id: V(1),
  campaign: 'thank-you-2026',
  status: 'uploaded',
  mentee_first_name: 'Chiamaka',
  mentee_last_name: 'Okafor',
  mentor_id: 'm1',
  mentor_first_name: 'Ada',
  mentor_last_name: 'Eze',
  consent_at: '2026-12-02T10:00:00Z',
  consent_version: '2026-11',
  duration_seconds: 48,
  has_clip: true,
  created_at: '2026-12-02T10:00:00Z',
  updated_at: '2026-12-02T10:00:00Z',
  reviewed_by: null,
  reviewed_at: null,
  review_reason: null,
  ...over,
});
const BY_STATUS: Record<string, WireAdminThankYouVideo[]> = {
  uploaded: [wire({})],
  approved: [wire({ id: V(2), status: 'approved', mentee_first_name: 'Ngozi' })],
  rejected: [
    wire({
      id: V(3),
      status: 'rejected',
      mentee_first_name: 'Bolu',
      review_reason: 'The sound is too quiet to hear.',
    }),
  ],
  invited: [
    wire({
      id: V(4),
      status: 'invited',
      mentee_first_name: 'Zainab',
      mentee_last_name: 'Musa',
      mentor_first_name: 'Yusuf',
      has_clip: false,
      duration_seconds: null,
    }),
  ],
  withdrawn: [
    wire({ id: V(5), status: 'withdrawn', mentee_first_name: 'Halima', has_clip: false }),
  ],
};

type Answer = (status: string | undefined) => unknown;
let playbacks = 0;
function serve(list?: Answer) {
  h.GET.mockImplementation(
    async (path: string, init: { params: { query?: { status?: string } } }) => {
      if (path === '/api/v1/admin/thank-you-videos') {
        const status = init.params.query?.status;
        if (list) return list(status);
        return res({
          data: status ? BY_STATUS[status] : Object.values(BY_STATUS).flat(),
          next_cursor: null,
        });
      }
      if (path === '/api/v1/admin/thank-you-videos/{invite_id}') {
        const id = (init as { params: { path: { invite_id: string } } }).params.path.invite_id;
        const row = Object.values(BY_STATUS)
          .flat()
          .find((v) => v.id === id);
        return row ? res(row) : res({ type: 'about:blank', title: 'Not found' }, 404);
      }
      if (path.endsWith('/playback')) {
        playbacks += 1;
        return res({
          playback_id: `pb-${playbacks}`,
          token: `${TOKEN}-${playbacks}`,
          expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
        });
      }
      return res(null, 404);
    },
  );
}
const listCalls = () =>
  h.GET.mock.calls.filter(([p]) => p === '/api/v1/admin/thank-you-videos').length;

const user = () => userEvent.setup();
const dialog = () => screen.getByRole('dialog');
async function openFirst(name = /Review Chiamaka O\./) {
  await user().click(await screen.findByRole('button', { name }));
  return dialog();
}

let consoleSpies: ReturnType<typeof vi.spyOn>[] = [];
beforeEach(() => {
  h.path = '/admin/thank-you-videos';
  h.stack = [];
  pushQuery.mockClear();
  replaceQuery.mockClear();
  vi.spyOn(window.history, 'back').mockImplementation(() => act(() => go(h.stack.pop() ?? '/')));
  h.GET.mockReset();
  h.POST.mockReset();
  h.track.mockReset();
  playbacks = 0;
  consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
    vi.spyOn(console, m),
  );
});
afterEach(() => {
  // The signed token is a credential: never in the console or an event.
  const said = JSON.stringify([...consoleSpies.flatMap((s) => s.mock.calls), h.track.mock.calls]);
  expect(said).not.toContain('secret-playback-token');
  consoleSpies.forEach((s) => s.mockRestore());
});

describe('Thank-you videos: the list', () => {
  it('header, six tabs with no counts, To review first: its rows as a table', async () => {
    serve();
    renderScreen(<ThankYouScreen />);
    expect(screen.getByRole('heading', { level: 1, name: 'Thank-you videos' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Watch each video before a mentor sees it. Only approved videos are shared.',
      ),
    ).toBeInTheDocument();
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
    expect(tabs).toEqual([
      'To review',
      'Approved',
      'Rejected',
      'Waiting for video',
      'Deleted',
      'All',
    ]);
    expect(screen.getByRole('tab', { name: 'To review', selected: true })).toBeInTheDocument();
    const table = await screen.findByRole('table', { name: 'Thank-you videos' });
    const row = within(table).getAllByRole('row')[1]!;
    expect(
      within(row).getByRole('button', { name: 'Review Chiamaka O.’s video for Ada' }),
    ).toBeInTheDocument();
    expect(within(row).getAllByText('0:48 · sent Dec 2').length).toBeGreaterThan(0);
    expect(within(row).getByText('To review')).toBeInTheDocument();
    expect(within(row).getByText('To Ada · 0:48 · sent Dec 2')).toBeInTheDocument();
    expect(h.GET.mock.calls[0]![1].params.query).toEqual({ limit: 20, status: 'uploaded' });
  });

  it.each([
    ['Approved', 'approved'],
    ['Rejected', 'rejected'],
    ['Waiting for video', 'invited'],
    ['Deleted', 'withdrawn'],
  ])('%s asks for status=%s', async (label, status) => {
    serve();
    renderScreen(<ThankYouScreen />);
    await screen.findByRole('table');
    await user().click(screen.getByRole('tab', { name: label }));
    await waitFor(() =>
      expect(h.GET.mock.calls.at(-1)![1].params.query).toEqual({ limit: 20, status }),
    );
  });

  it('All asks for no status', async () => {
    serve();
    renderScreen(<ThankYouScreen />);
    await screen.findByRole('table');
    await user().click(screen.getByRole('tab', { name: 'All' }));
    await waitFor(() => expect(h.GET.mock.calls.at(-1)![1].params.query).toEqual({ limit: 20 }));
  });

  it('waiting rows have no control and open nothing', async () => {
    serve();
    renderScreen(<ThankYouScreen />);
    await screen.findByRole('table');
    await user().click(screen.getByRole('tab', { name: 'Waiting for video' }));
    const name = await screen.findByText('Zainab M.');
    const row = name.closest('[role="row"]') as HTMLElement;
    expect(within(row).queryByRole('button')).toBeNull();
    expect(within(row).getAllByText('No video yet').length).toBeGreaterThan(0);
    expect(within(row).getByText('Waiting')).toBeInTheDocument();
    await user().click(row);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(h.GET.mock.calls.some(([p]) => String(p).endsWith('/playback'))).toBe(false);
  });

  it('loading: skeleton rows', () => {
    h.GET.mockReturnValue(new Promise(() => {}));
    renderScreen(<ThankYouScreen />);
    expect(screen.getByText('Loading videos').closest('[aria-busy="true"]')).toBeInTheDocument();
  });

  it('error comes before empty, with Try again', async () => {
    let fail = true;
    serve(() => (fail ? res(null, 500) : res({ data: [], next_cursor: null })));
    renderScreen(<ThankYouScreen />);
    expect(
      // A 500 is retried once first (retryOnce).
      await screen.findByRole(
        'heading',
        { name: 'We couldn’t load the videos' },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Nothing to review')).toBeNull();
    fail = false;
    await user().click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Nothing to review' })).toBeInTheDocument();
  });

  it.each([
    ['To review', 'Nothing to review'],
    ['Approved', 'No approved videos yet'],
    ['Rejected', 'No rejected videos'],
    ['Waiting for video', 'Everyone has sent a video'],
    ['Deleted', 'No deleted videos'],
    ['All', 'No videos yet'],
  ])('empty %s: "%s"', async (label, title) => {
    serve(() => res({ data: [], next_cursor: null }));
    renderScreen(<ThankYouScreen />);
    await screen.findByRole('heading', { name: 'Nothing to review' });
    await user().click(screen.getByRole('tab', { name: label }));
    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
  });

  it('Show more loads the next page into the same table', async () => {
    serve((status) =>
      h.GET.mock.calls.filter(([, i]) => i.params.query?.cursor).length
        ? res({ data: [wire({ id: V(9), mentee_first_name: 'Efua' })], next_cursor: null })
        : res({ data: BY_STATUS[status ?? 'uploaded'], next_cursor: '20' }),
    );
    renderScreen(<ThankYouScreen />);
    await user().click(await screen.findByRole('button', { name: 'Show more' }));
    expect(await screen.findByRole('button', { name: /Review Efua O\./ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
  });
});

describe('Thank-you videos: the review', () => {
  it('a video to review: the clip, Delete, Reject and Approve; Approve moves it, with a toast', async () => {
    serve();
    h.POST.mockResolvedValue(res(wire({ status: 'approved' })));
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    expect(within(d).getByRole('heading', { name: 'Chiamaka O. to Ada' })).toBeInTheDocument();
    expect(within(d).getByText('To review · 0:48 · sent Dec 2')).toBeInTheDocument();
    expect(await within(d).findByTestId('player')).toHaveAttribute('data-id', 'pb-1');
    expect(
      within(d)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(expect.arrayContaining(['Delete video', 'Reject', 'Approve video']));
    const before = listCalls();
    await user().click(within(d).getByRole('button', { name: 'Approve video' }));
    expect(h.POST).toHaveBeenCalledWith('/api/v1/admin/thank-you-videos/{invite_id}/approve', {
      params: { path: { invite_id: V(1) } },
    });
    expect(await screen.findByText('Video approved')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(listCalls()).toBeGreaterThan(before));
  });

  it('Reject asks for an optional reason in place (capped at 1000), Back drops it', async () => {
    serve();
    h.POST.mockResolvedValue(res(wire({ status: 'rejected' })));
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    await user().click(within(d).getByRole('button', { name: 'Reject' }));
    const box = within(d).getByRole('textbox', { name: 'Reason (optional, team only)' });
    expect(box).toHaveAttribute('maxLength', '1000');
    expect(box).toHaveAttribute('placeholder', 'For example: the sound is too quiet');
    expect(within(d).queryByRole('button', { name: 'Approve video' })).toBeNull();
    await user().type(box, 'Too dark');
    await user().click(within(d).getByRole('button', { name: 'Back' }));
    expect(within(d).queryByRole('textbox')).toBeNull();
    // Without a reason: no body at all.
    await user().click(within(d).getByRole('button', { name: 'Reject' }));
    expect(within(d).getByRole('textbox')).toHaveValue('');
    await user().click(within(d).getByRole('button', { name: 'Reject video' }));
    expect(h.POST).toHaveBeenCalledWith('/api/v1/admin/thank-you-videos/{invite_id}/reject', {
      params: { path: { invite_id: V(1) } },
    });
    expect(await screen.findByText('Video rejected')).toBeInTheDocument();
  });

  it('a reason given is sent', async () => {
    serve();
    h.POST.mockResolvedValue(res(wire({ status: 'rejected' })));
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    await user().click(within(d).getByRole('button', { name: 'Reject' }));
    await user().type(within(d).getByRole('textbox'), 'The sound is too quiet');
    await user().click(within(d).getByRole('button', { name: 'Reject video' }));
    expect(h.POST.mock.calls[0]![1].body).toEqual({ reason: 'The sound is too quiet' });
  });

  it('approved: only Delete; rejected: the reason and only Delete; deleted: no buttons, no clip', async () => {
    serve();
    renderScreen(<ThankYouScreen />);
    await screen.findByRole('table');
    await user().click(screen.getByRole('tab', { name: 'Approved' }));
    let d = await openFirst(/Review Ngozi O\./);
    expect(within(d).getByRole('button', { name: 'Delete video' })).toBeInTheDocument();
    expect(within(d).queryByRole('button', { name: /Approve|Reject/ })).toBeNull();
    await user().click(within(d).getByRole('button', { name: 'Close' }));

    await user().click(screen.getByRole('tab', { name: 'Rejected' }));
    d = await openFirst(/Review Bolu O\./);
    expect(within(d).getByText('The sound is too quiet to hear.')).toBeInTheDocument();
    expect(within(d).getByText('Reason:')).toBeInTheDocument();
    expect(within(d).queryByRole('button', { name: /Approve|Reject/ })).toBeNull();
    expect(within(d).getByRole('button', { name: 'Delete video' })).toBeInTheDocument();
    await user().click(within(d).getByRole('button', { name: 'Close' }));

    await user().click(screen.getByRole('tab', { name: 'Deleted' }));
    const playbacksBefore = playbacks;
    d = await openFirst(/Review Halima O\./);
    expect(within(d).queryByRole('button', { name: /Delete|Approve|Reject/ })).toBeNull();
    expect(within(d).queryByTestId('player')).toBeNull();
    expect(playbacks).toBe(playbacksBefore);
  });

  it('409: someone else reviewed it; the message stays, the buttons go, the list refetches', async () => {
    serve();
    h.POST.mockResolvedValue(
      res({ type: '/problems/video-not-reviewable', title: 'Not reviewable' }, 409),
    );
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    const before = listCalls();
    await user().click(within(d).getByRole('button', { name: 'Approve video' }));
    expect(
      await within(d).findByText(
        'Someone else already reviewed this video. The list is now up to date.',
      ),
    ).toHaveAttribute('role', 'alert');
    expect(within(d).queryByRole('button', { name: /Approve|Reject|Delete/ })).toBeNull();
    await waitFor(() => expect(listCalls()).toBeGreaterThan(before));
  });

  it('another failure keeps the buttons, with the shared failed line', async () => {
    serve();
    h.POST.mockResolvedValue(res(null, 500));
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    await user().click(within(d).getByRole('button', { name: 'Approve video' }));
    expect(
      await within(d).findByText('That didn’t go through. Nothing changed, try again.'),
    ).toBeInTheDocument();
    expect(within(d).getByRole('button', { name: 'Approve video' })).toBeEnabled();
  });

  it('Delete asks first: Keep video goes back; a 502 says the host refused; then it deletes', async () => {
    serve();
    h.POST.mockResolvedValueOnce(res(null, 502)).mockResolvedValueOnce(
      res(wire({ status: 'withdrawn', has_clip: false })),
    );
    renderScreen(<ThankYouScreen />);
    let d = await openFirst();
    await user().click(within(d).getByRole('button', { name: 'Delete video' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Delete this video?' });
    expect(
      within(confirm).getByText(
        'Use this when the mentee asks for their video to be removed. It’s deleted from our video host for good and can’t be undone.',
      ),
    ).toBeInTheDocument();
    await user().click(within(confirm).getByRole('button', { name: 'Keep video' }));
    d = dialog();
    expect(within(d).getByRole('heading', { name: 'Chiamaka O. to Ada' })).toBeInTheDocument();
    expect(h.POST).not.toHaveBeenCalled();

    await user().click(within(d).getByRole('button', { name: 'Delete video' }));
    const again = screen.getByRole('alertdialog');
    await user().click(within(again).getByRole('button', { name: 'Delete video' }));
    expect(
      await within(again).findByText(
        'We couldn’t delete the video from our video host. Nothing has changed. Try again in a moment.',
      ),
    ).toBeInTheDocument();
    await user().click(within(again).getByRole('button', { name: 'Delete video' }));
    expect(await screen.findByText('Video deleted')).toBeInTheDocument();
    expect(h.POST).toHaveBeenLastCalledWith('/api/v1/admin/thank-you-videos/{invite_id}/withdraw', {
      params: { path: { invite_id: V(1) } },
    });
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('a player that fails offers Reload video, which plays the newest token', async () => {
    serve();
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    const player = await within(d).findByTestId('player');
    expect(player).toHaveAttribute('data-token', `${TOKEN}-1`);
    await user().click(within(player).getByRole('button', { name: 'Break the player' }));
    expect(within(d).getByText('The video didn’t load.')).toBeInTheDocument();
    await user().click(within(d).getByRole('button', { name: 'Reload video' }));
    expect(await within(d).findByTestId('player')).toBeInTheDocument();
  });

  it('a playback that fails to load offers Reload video, which asks again', async () => {
    let fail = true;
    serve();
    const base = h.GET.getMockImplementation()!;
    h.GET.mockImplementation(async (path: string, init: never) =>
      String(path).endsWith('/playback') && fail ? res(null, 404) : base(path, init),
    );
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    expect(await within(d).findByText('The video didn’t load.')).toBeInTheDocument();
    fail = false;
    await user().click(within(d).getByRole('button', { name: 'Reload video' }));
    expect(await within(d).findByTestId('player')).toHaveAttribute('data-token', `${TOKEN}-1`);
  });
});

describe('Thank-you videos: the address', () => {
  it('opening a row pushes /admin/thank-you-videos/{id}; closing steps Back to the list', async () => {
    serve();
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    expect(pushQuery).toHaveBeenCalledWith(`/admin/thank-you-videos/${V(1)}`);
    expect(h.path).toBe(`/admin/thank-you-videos/${V(1)}`);
    // From the list: the row it has, no single-row fetch.
    expect(h.GET.mock.calls.some(([p]) => p === '/api/v1/admin/thank-you-videos/{invite_id}')).toBe(
      false,
    );
    await user().click(within(d).getByRole('button', { name: 'Close' }));
    expect(window.history.back).toHaveBeenCalledTimes(1);
    expect(h.path).toBe('/admin/thank-you-videos');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a done review goes back to the list address too', async () => {
    serve();
    h.POST.mockResolvedValue(res(wire({ status: 'approved' })));
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    await user().click(within(d).getByRole('button', { name: 'Approve video' }));
    await screen.findByText('Video approved');
    expect(h.path).toBe('/admin/thank-you-videos');
  });

  it('the browser’s Back closes the review', async () => {
    serve();
    renderScreen(<ThankYouScreen />);
    await openFirst();
    act(() => go('/admin/thank-you-videos'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a deep link opens that video, fetched on its own, even from another tab; closing replaces the address', async () => {
    h.path = `/admin/thank-you-videos/${V(3)}`;
    serve();
    renderScreen(<ThankYouScreen />);
    const d = await screen.findByRole('dialog');
    expect(within(d).getByRole('heading', { name: 'Bolu O. to Ada' })).toBeInTheDocument();
    expect(within(d).getByText('The sound is too quiet to hear.')).toBeInTheDocument();
    expect(h.GET).toHaveBeenCalledWith('/api/v1/admin/thank-you-videos/{invite_id}', {
      params: { path: { invite_id: V(3) } },
      signal: expect.any(AbortSignal),
    });
    await user().click(within(d).getByRole('button', { name: 'Close' }));
    expect(window.history.back).not.toHaveBeenCalled();
    expect(replaceQuery).toHaveBeenCalledWith('/admin/thank-you-videos');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('a deep link to a video that isn’t there says so over the list, no error page', async () => {
    h.path = `/admin/thank-you-videos/${V(7)}`;
    serve();
    renderScreen(<ThankYouScreen />);
    expect(
      await screen.findByText('We couldn’t find that video. It may have been deleted.'),
    ).toBeInTheDocument();
    expect(replaceQuery).toHaveBeenCalledWith('/admin/thank-you-videos');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
});

describe('Thank-you videos: kept out of a session replay', () => {
  it('the review and its clip sit in a blocked subtree; so does the delete confirm', async () => {
    serve();
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    // The dialog portals out of the admin layout's wrapper: its root blocks itself.
    expect(d.parentElement).toHaveAttribute('data-no-replay', '');
    expect((await within(d).findByTestId('player')).closest('[data-no-replay]')).not.toBeNull();
    await user().click(within(d).getByRole('button', { name: 'Delete video' }));
    expect(screen.getByRole('alertdialog').closest('[data-no-replay]')).not.toBeNull();
  });
});

describe('Thank-you videos: closing while busy', () => {
  it('Escape while Approve is on its way keeps the review open; a failure then shows in it', async () => {
    serve();
    let answer: (v: unknown) => void = () => {};
    h.POST.mockReturnValue(new Promise((r) => (answer = r)));
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    await user().click(within(d).getByRole('button', { name: 'Approve video' }));
    await user().keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBe(d);
    expect(h.path).toBe(`/admin/thank-you-videos/${V(1)}`);
    await act(async () => answer(res(null, 500)));
    expect(
      await within(d).findByText('That didn’t go through. Nothing changed, try again.'),
    ).toBeInTheDocument();
  });
});

describe('Thank-you videos: Forward after a decision', () => {
  it('reopens the video as it is now, not as it was before Approve', async () => {
    let approved = false;
    serve();
    const base = h.GET.getMockImplementation()!;
    h.GET.mockImplementation(async (path: string, init: never) => {
      const status = (init as { params: { query?: { status?: string } } }).params.query?.status;
      if (approved && path === '/api/v1/admin/thank-you-videos' && status === 'uploaded')
        return res({ data: [], next_cursor: null });
      if (approved && path === '/api/v1/admin/thank-you-videos/{invite_id}')
        return res(wire({ status: 'approved' }));
      return base(path, init);
    });
    h.POST.mockImplementation(async () => {
      approved = true;
      return res(wire({ status: 'approved' }));
    });
    renderScreen(<ThankYouScreen />);
    const d = await openFirst();
    await user().click(within(d).getByRole('button', { name: 'Approve video' }));
    await screen.findByText('Video approved');
    await screen.findByRole('heading', { name: 'Nothing to review' });
    // The browser's Forward: the same address again.
    act(() => go(`/admin/thank-you-videos/${V(1)}`));
    const again = await screen.findByRole('dialog');
    expect(await within(again).findByText(/^Approved · /)).toBeInTheDocument();
    expect(within(again).queryByRole('button', { name: 'Approve video' })).toBeNull();
    expect(within(again).getByRole('button', { name: 'Delete video' })).toBeInTheDocument();
  });
});

describe('Thank-you videos: only an invite id opens a review', () => {
  it('videoIdFrom reads a UUID and nothing else', () => {
    expect(videoIdFrom(`/admin/thank-you-videos/${V(1)}`)).toBe(V(1));
    expect(videoIdFrom(`/admin/thank-you-videos/${V(1).toUpperCase()}`)).toBe(V(1).toUpperCase());
    expect(videoIdFrom('/admin/thank-you-videos')).toBeNull();
    expect(videoIdFrom('/admin/thank-you-videos/nope')).toBeNull();
    expect(videoIdFrom('/admin/thank-you-videos/%E0%A4%A')).toBeNull();
    expect(videoIdFrom(`/admin/thank-you-videos/${V(1)}/x`)).toBeNull();
    expect(videoIdFrom(`/admin/thank-you-videos/${V(1)}x`)).toBeNull();
  });

  it('a link that isn’t an id: not found, with no fetch for it', async () => {
    h.path = '/admin/thank-you-videos/nope';
    serve();
    renderScreen(<ThankYouScreen />);
    expect(
      await screen.findByText('We couldn’t find that video. It may have been deleted.'),
    ).toBeInTheDocument();
    expect(replaceQuery).toHaveBeenCalledWith('/admin/thank-you-videos');
    expect(h.GET.mock.calls.some(([p]) => p === '/api/v1/admin/thank-you-videos/{invite_id}')).toBe(
      false,
    );
  });
});
