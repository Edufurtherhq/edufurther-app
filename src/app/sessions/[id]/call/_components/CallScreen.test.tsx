import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CallSignal } from '@/lib/vendor/daily';
import type { SessionRoom } from '@/types/booking';
import type { CallReason } from '@/types/sessionCall';
import { CallScreen } from './CallScreen';
import {
  at,
  h,
  MENTEE,
  movedRoom,
  remote,
  replace,
  push,
  sessionRoom,
  setupSessionJoinHarness,
  troubleRoom,
} from '../../_components/sessionJoin.harness';

vi.mock('next/navigation', async () =>
  (await import('../../_components/sessionJoin.harness')).mocks.navigation(),
);
vi.mock('@/lib/api/data/viewer', async () =>
  (await import('../../_components/sessionJoin.harness')).mocks.viewer(),
);
vi.mock('@/lib/api/data/sessionRoom', async () =>
  (await import('../../_components/sessionJoin.harness')).mocks.sessionRoom(),
);
vi.mock('@/lib/api/data/sessionAnswers', async () =>
  (await import('../../_components/sessionJoin.harness')).mocks.sessionAnswers(),
);
vi.mock('@/lib/utils/standalone', async (orig) =>
  (await import('../../_components/sessionJoin.harness')).mocks.standalone(await orig()),
);

/** The token the mocked call-token hands out: it must reach Daily's join and nothing else. */
const TOKEN = 'eyJ-meeting-token-6f1c9a';
const ROOM = 'https://edufurther.daily.co/room-b1';

const net = vi.hoisted(() => ({
  post: vi.fn(),
  token: { status: 200, body: {} as unknown },
}));
vi.mock('@/lib/api/data/http', () => ({ api: { POST: (...a: unknown[]) => net.post(...a) } }));

type FakeFrame = {
  listener?: (s: CallSignal) => void;
  on: (l: (s: CallSignal) => void) => void;
  join: ReturnType<typeof vi.fn>;
  destroy: ReturnType<typeof vi.fn>;
};
const daily = vi.hoisted(() => ({
  supported: true,
  throwOnCreate: false,
  frames: [] as FakeFrame[],
}));
vi.mock('@/lib/vendor/daily', async (orig) => ({
  ...(await orig<typeof import('@/lib/vendor/daily')>()),
  loadDaily: async () => ({
    supported: () => daily.supported,
    create: () => {
      if (daily.throwOnCreate) throw new Error('Duplicate DailyIframe instances are not allowed');
      const f: FakeFrame = {
        on: (l) => void (f.listener = l),
        join: vi.fn(async () => {}),
        destroy: vi.fn(async () => {}),
      };
      daily.frames.push(f);
      return f;
    },
  }),
}));
const tracked = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/track', () => ({ track: tracked }));
const sentry = vi.hoisted(() => vi.fn(async () => null));
vi.mock('@/lib/vendor/errors', () => ({ reportError: sentry }));

setupSessionJoinHarness();

// jsdom has no scrolling: the left screen's scroll to the top lands here.
let scrollTo: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  daily.supported = true;
  daily.throwOnCreate = false;
  daily.frames.length = 0;
  tracked.mockReset();
  sentry.mockClear();
  net.token = {
    status: 200,
    body: { room_url: ROOM, meeting_token: TOKEN, expires_at: '2026-10-04T18:00:00Z' },
  };
  net.post.mockReset();
  net.post.mockImplementation(async (path: string) => {
    if (path.endsWith('/call-report')) return { response: { ok: true, status: 204 } };
    const { status, body } = net.token;
    return {
      data: status === 200 ? body : undefined,
      error: status === 200 ? undefined : body,
      response: { ok: status === 200, status },
    };
  });
});

const tokenCalls = () => net.post.mock.calls.filter((c) => String(c[0]).endsWith('/call-token'));
const reports = () =>
  net.post.mock.calls.filter((c) => String(c[0]).endsWith('/call-report')).map((c) => c[1].body);
const frame = () => daily.frames.at(-1)!;
const emit = (s: CallSignal) => act(() => frame().listener!(s));

/** Rendered, with the frame made and joined. */
async function started() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const view = render(<CallScreen id="b1" />);
  await vi.waitFor(() => expect(frame().join).toHaveBeenCalled());
  return { user, ...view };
}

describe('the call page: starting', () => {
  it('says it is starting, then hands the token straight to Daily', async () => {
    render(<CallScreen id="b1" />);
    expect(screen.getByRole('status')).toHaveTextContent('Starting your call…');
    await vi.waitFor(() => expect(daily.frames).toHaveLength(1));
    expect(frame().join).toHaveBeenCalledWith(ROOM, TOKEN);
    expect(tokenCalls()).toHaveLength(1);
    // Nothing that counts presses: never /join or /door.
    expect(net.post.mock.calls.map((c) => c[0])).toEqual([
      '/api/v1/sessions/{session_id}/call-token',
    ]);
  });

  it('asks for the camera when the frame has loaded and it hasn’t started', async () => {
    await started();
    emit({ kind: 'loaded' });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('status')).toHaveTextContent('Allow your camera and microphone');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Choose Allow so Amara can see and hear you.',
    );
    emit({ kind: 'camera_started' });
    expect(screen.queryByText('Allow your camera and microphone')).not.toBeInTheDocument();
  });

  it('joined: our message goes, and the join is reported once', async () => {
    await started();
    emit({ kind: 'joined' });
    emit({ kind: 'joined' });
    expect(screen.queryByRole('heading', { level: 2, name: /call/i })).not.toBeInTheDocument();
    expect(reports()).toEqual([{ outcome: 'joined' }]);
    expect(tracked).toHaveBeenCalledWith('session_call_joined', { session_id: 'b1' });
    expect(screen.getByRole('region', { name: 'Video call' })).toBeInTheDocument();
  });

  it('before the start: the session page’s phase, never "Live now" (QA D3)', async () => {
    vi.setSystemTime(at('16:26:00'));
    await started();
    const header = screen.getByRole('banner');
    expect(within(header).getByText('Upcoming')).toBeInTheDocument();
    expect(within(header).getByText('Starts at 6:00 pm')).toBeInTheDocument();
    expect(within(header).queryByText('Live now')).not.toBeInTheDocument();
    expect(within(header).queryByText(/min left/)).not.toBeInTheDocument();
  });

  it('while it runs: Live now and the minutes left', async () => {
    vi.setSystemTime(at('17:05:00'));
    await started();
    const header = screen.getByRole('banner');
    expect(within(header).getByText('Live now')).toBeInTheDocument();
    expect(within(header).getByText('Ends 6:30 pm · 25 min left')).toBeInTheDocument();
  });

  it('after the end, in the rejoin grace: Ended, and the call stays usable (QA D2)', async () => {
    vi.setSystemTime(at('17:40:00'));
    const data = sessionRoom();
    h.room = remote({
      ...data,
      booking: { ...data.booking, doorClosesAt: '2026-10-04T18:15:00Z' },
    });
    await started();
    emit({ kind: 'joined' });
    const header = screen.getByRole('banner');
    expect(within(header).getByText('Ended')).toBeInTheDocument();
    expect(
      within(header).getByText('Ended at 6:30 pm · You can still rejoin for a short while.'),
    ).toBeInTheDocument();
    expect(within(header).queryByText('Live now')).not.toBeInTheDocument();
    expect(within(header).queryByText(/0 min left/)).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Video call' })).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('the header’s session title is the page’s h1', async () => {
    await started();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/\S/);
  });
});

describe('the call page: why a call didn’t start', () => {
  it.each<[CallSignal, CallReason, string, boolean]>([
    [
      { kind: 'failed', reason: 'cam_blocked_site', camera: true },
      'cam_blocked_site',
      'Your camera and microphone are blocked',
      true,
    ],
    [
      { kind: 'failed', reason: 'cam_blocked_os', camera: true },
      'cam_blocked_os',
      'Your camera and microphone are blocked',
      true,
    ],
    [
      { kind: 'failed', reason: 'cam_in_use', camera: true },
      'cam_in_use',
      'Another app is using your camera or mic',
      true,
    ],
    [
      { kind: 'failed', reason: 'cam_not_found', camera: true },
      'cam_not_found',
      'We can’t find a camera or microphone',
      true,
    ],
    [{ kind: 'failed', reason: 'load_failed' }, 'load_failed', 'The call didn’t load', true],
    [
      { kind: 'failed', reason: 'join_error' },
      'join_error',
      'We couldn’t get you into the call',
      true,
    ],
    [
      { kind: 'failed', reason: 'browser_unsupported', camera: true },
      'browser_unsupported',
      'This browser can’t run the call',
      false,
    ],
    [{ kind: 'failed', reason: 'closed' }, 'closed', 'Joining has closed', false],
  ])('%o shows its words and reports %s', async (signal, reason, title, retry) => {
    await started();
    emit(signal);
    const alert = screen.getByRole('alert');
    expect(within(alert).getByRole('heading', { name: title })).toBeInTheDocument();
    expect(!!within(alert).queryByRole('button', { name: 'Try again' })).toBe(retry);
    const outcome = reason === 'load_failed' ? 'load_failed' : 'join_error';
    expect(reports()).toEqual([{ outcome, type: reason }]);
    expect(tracked).toHaveBeenCalledWith('session_call_error', { session_id: 'b1', type: reason });
    // Sentry hears the code, never Daily's words.
    expect(sentry).toHaveBeenCalledTimes(1);
    expect((sentry.mock.calls[0] as unknown[])[0]).toMatchObject({
      message: `Call did not start: ${reason}`,
    });
  });

  it('closed says the rule and links back to the session', async () => {
    await started();
    emit({ kind: 'failed', reason: 'closed' });
    expect(
      screen.getByText('Joining closed at 6:15 pm, 15 minutes after the start.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the session' })).toHaveAttribute(
      'href',
      '/sessions/b1',
    );
  });

  it('Try again destroys the frame, asks for a new token and joins again', async () => {
    const { user } = await started();
    emit({ kind: 'failed', reason: 'cam_in_use', camera: true });
    const first = frame();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await vi.waitFor(() => expect(daily.frames).toHaveLength(2));
    expect(first.destroy).toHaveBeenCalled();
    expect(tokenCalls()).toHaveLength(2);
    expect(frame().join).toHaveBeenCalledWith(ROOM, TOKEN);
    // The button pressed is gone: focus lands on the new message, not the body.
    expect(screen.getByRole('heading', { name: 'Starting your call…' })).toHaveFocus();
  });

  it('a browser Daily can’t run in asks for no token', async () => {
    daily.supported = false;
    render(<CallScreen id="b1" />);
    expect(
      await screen.findByRole('heading', { name: 'This browser can’t run the call' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Open this page in the latest Chrome or Safari browser.'),
    ).toBeInTheDocument();
    expect(tokenCalls()).toHaveLength(0);
  });

  it('a join Daily turns down never blames the network', async () => {
    await started();
    emit({ kind: 'failed', reason: 'join_error' });
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Try again in a moment.');
    expect(alert).not.toHaveTextContent('slow or work network');
  });

  it('a frame Daily won’t make (a throw) fails with Try again, never stuck on Starting', async () => {
    daily.throwOnCreate = true;
    render(<CallScreen id="b1" />);
    const alert = await screen.findByRole('alert');
    expect(
      within(alert).getByRole('heading', { name: 'The call didn’t load' }),
    ).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByText('Starting your call…')).not.toBeInTheDocument();
    expect(reports()).toEqual([{ outcome: 'load_failed', type: 'load_failed' }]);
  });

  it('a failed load attempt is only counted: Daily tries again', async () => {
    await started();
    emit({ kind: 'load_retry' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(reports()).toEqual([]);
    expect(tracked).toHaveBeenCalledWith('session_call_load_retry', { session_id: 'b1' });
    expect(sentry).not.toHaveBeenCalled();
  });

  it('a room not open yet (Daily’s nbf): back to the session page, as call-token’s 409', async () => {
    await started();
    emit({ kind: 'not_open' });
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/sessions/b1?enter=notopen'));
    expect(reports()).toEqual([]);
    expect(sentry).not.toHaveBeenCalled();
  });

  it('a frame that never loads: after 30 s the call didn’t load, never stuck on Starting', async () => {
    await started();
    await act(() => vi.advanceTimersByTimeAsync(29_000));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Starting your call…' })).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    const alert = screen.getByRole('alert');
    expect(
      within(alert).getByRole('heading', { name: 'The call didn’t load' }),
    ).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(reports()).toEqual([{ outcome: 'load_failed', type: 'load_failed' }]);
    expect(tracked).toHaveBeenCalledWith('session_call_load_timeout', { session_id: 'b1' });
    // Daily stops trying behind the message.
    expect(frame().destroy).toHaveBeenCalled();
  });

  it('a frame that loads in time is never timed out', async () => {
    await started();
    await act(() => vi.advanceTimersByTimeAsync(5_000));
    emit({ kind: 'loaded' });
    emit({ kind: 'camera_started' });
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(reports()).toEqual([]);
    expect(tracked).not.toHaveBeenCalledWith('session_call_load_timeout', expect.anything());
  });

  it('no camera and no join 12 s after the frame loads: our message steps aside', async () => {
    await started();
    emit({ kind: 'loaded' });
    // A second short of it: the harness's clock also moves with real time.
    await act(() => vi.advanceTimersByTimeAsync(11_000));
    expect(screen.getByText('Allow your camera and microphone')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Video call' }).firstElementChild).toHaveAttribute(
      'inert',
    );
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(screen.queryByText('Allow your camera and microphone')).not.toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Video call' }).firstElementChild,
    ).not.toHaveAttribute('inert');
    expect(tracked).toHaveBeenCalledWith('session_call_unblocked', { session_id: 'b1' });
    expect(reports()).toEqual([]);
  });

  it('the camera starting in time: nothing steps aside or is counted later', async () => {
    await started();
    emit({ kind: 'loaded' });
    emit({ kind: 'camera_started' });
    await act(() => vi.advanceTimersByTimeAsync(12_000));
    expect(tracked).not.toHaveBeenCalledWith('session_call_unblocked', expect.anything());
  });

  it('a camera problem Prebuilt gets past clears once they join', async () => {
    await started();
    emit({ kind: 'failed', reason: 'cam_blocked_site', camera: true });
    emit({ kind: 'joined' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('the call page: the token’s refusals', () => {
  it('joining closed: the message, and nothing reported back to the server', async () => {
    net.token = { status: 409, body: { type: '/problems/join-window-closed' } };
    render(<CallScreen id="b1" />);
    expect(await screen.findByRole('heading', { name: 'Joining has closed' })).toBeInTheDocument();
    expect(daily.frames).toHaveLength(0);
    expect(reports()).toEqual([]);
  });

  it('not open yet: back to the session page, which says so', async () => {
    net.token = { status: 409, body: { type: '/problems/room-not-open' } };
    render(<CallScreen id="b1" />);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/sessions/b1?enter=notopen'));
  });

  it('not on Daily any more: back to the session page', async () => {
    net.token = { status: 409, body: { type: '/problems/not-daily' } };
    render(<CallScreen id="b1" />);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/sessions/b1'));
  });

  it('not one of theirs: the session page’s not-found', async () => {
    net.token = { status: 404, body: {} };
    render(<CallScreen id="b1" />);
    expect(await screen.findByText('This session isn’t available')).toBeInTheDocument();
  });

  it('the network: the call didn’t load, with Try again', async () => {
    net.token = { status: 503, body: {} };
    render(<CallScreen id="b1" />);
    expect(
      await screen.findByRole('heading', { name: 'The call didn’t load' }),
    ).toBeInTheDocument();
  });

  it('a session that isn’t on EduFurther video never asks for a token', async () => {
    h.room = remote(sessionRoom({}, {}, 'google_meet'));
    render(<CallScreen id="b1" />);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/sessions/b1'));
    expect(tokenCalls()).toHaveLength(0);
  });

  it('a session that didn’t load: error before anything else', async () => {
    h.room = remote<SessionRoom>(null, { error: { kind: 'notFound', message: '', status: 404 } });
    render(<CallScreen id="b1" />);
    expect(screen.getByText('This session isn’t available')).toBeInTheDocument();
    expect(tokenCalls()).toHaveLength(0);
  });
});

describe('the call page: the poll and the frame', () => {
  it('a re-read session never makes a new frame', async () => {
    const { rerender } = await started();
    emit({ kind: 'joined' });
    for (let i = 0; i < 3; i++) {
      h.room = remote(sessionRoom({}, { inRoom: i % 2 === 0 }));
      rerender(<CallScreen id="b1" />);
    }
    expect(daily.frames).toHaveLength(1);
    expect(frame().destroy).not.toHaveBeenCalled();
    expect(tokenCalls()).toHaveLength(1);
  });

  it('leaving the page destroys the frame', async () => {
    const { unmount } = await started();
    unmount();
    expect(frame().destroy).toHaveBeenCalled();
  });
});

describe('the call page: leaving', () => {
  it('Go to Bookings asks first; Stay keeps the call, Leave call goes', async () => {
    const { user } = await started();
    emit({ kind: 'joined' });
    await user.click(screen.getByRole('link', { name: 'Go to Bookings' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Leave the call?' });
    expect(dialog).toHaveTextContent('Going to Bookings ends the call for you.');
    await user.click(within(dialog).getByRole('button', { name: 'Stay in the call' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    await user.click(screen.getByRole('link', { name: 'Go to Bookings' }));
    await user.click(screen.getByRole('button', { name: 'Leave call' }));
    expect(push).toHaveBeenCalledWith('/bookings');
    expect(reports()).toEqual([{ outcome: 'joined' }, { outcome: 'left' }]);
  });

  it('Daily’s Leave: "You left the call", Rejoin, and I’m done', async () => {
    // Before the scheduled end: rejoin until it ends.
    vi.setSystemTime(at('17:05:00'));
    const data = sessionRoom();
    h.room = remote({
      ...data,
      booking: { ...data.booking, other: { ...data.booking.other, inRoom: true } },
    });
    const { user } = await started();
    emit({ kind: 'joined' });
    emit({ kind: 'left' });
    expect(screen.getByRole('heading', { level: 1, name: 'You left the call' })).toHaveFocus();
    expect(
      screen.getByText('Amara is still in the call. You can rejoin until the session ends.'),
    ).toBeInTheDocument();
    expect(reports()).toEqual([{ outcome: 'joined' }, { outcome: 'left' }]);
    await user.click(screen.getByRole('button', { name: 'I’m done' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'This session has ended for you' }),
    ).toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: 'Go to Bookings' });
    expect(links.at(-1)).toHaveAttribute('href', '/bookings');
    expect(screen.queryByRole('button', { name: 'Rejoin call' })).not.toBeInTheDocument();
  });

  it('the left screen opens at the top: focus on its heading without scrolling (QA D4)', async () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    await started();
    emit({ kind: 'joined' });
    emit({ kind: 'left' });
    const heading = screen.getByRole('heading', { level: 1, name: 'You left the call' });
    expect(heading).toHaveFocus();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    const onHeading = focus.mock.contexts.flatMap((el, i) =>
      el === heading ? [focus.mock.calls[i]] : [],
    );
    expect(onHeading).toEqual([[{ preventScroll: true }]]);
    focus.mockRestore();
  });

  it('left after the end, in the rejoin grace: rejoin for a short while (QA D2)', async () => {
    vi.setSystemTime(at('17:40:00'));
    const data = sessionRoom();
    h.room = remote({
      ...data,
      booking: {
        ...data.booking,
        doorClosesAt: '2026-10-04T18:15:00Z',
        other: { ...data.booking.other, inRoom: true },
      },
    });
    await started();
    emit({ kind: 'joined' });
    emit({ kind: 'left' });
    expect(
      screen.getByText('Amara is still in the call. You can still rejoin for a short while.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/until the session ends/)).not.toBeInTheDocument();
  });

  it('left with the other person gone too: no "still in the call", and Not here yet', async () => {
    // Before the scheduled end: rejoin until it ends.
    vi.setSystemTime(at('17:05:00'));
    const data = sessionRoom();
    h.room = remote({
      ...data,
      booking: { ...data.booking, other: { ...data.booking.other, inRoom: false } },
    });
    await started();
    emit({ kind: 'joined' });
    emit({ kind: 'left' });
    expect(screen.getByText('You can rejoin until the session ends.')).toBeInTheDocument();
    expect(screen.queryByText(/is still in the call/)).not.toBeInTheDocument();
    expect(screen.getByText('Not here yet')).toBeInTheDocument();
  });

  it('Rejoin asks for a fresh token and a new frame', async () => {
    const { user } = await started();
    emit({ kind: 'joined' });
    emit({ kind: 'left' });
    // The live region stays mounted across the swap, so its new words are heard.
    const region = document.querySelector('p.sr-only[role="status"]');
    expect(region).toBeEmptyDOMElement();
    await user.click(screen.getByRole('button', { name: 'Rejoin call' }));
    await vi.waitFor(() => expect(daily.frames).toHaveLength(2));
    expect(tokenCalls()).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Starting your call…' })).toHaveFocus();
    expect(document.querySelector('p.sr-only[role="status"]')).toBe(region);
    expect(region).toHaveTextContent('Starting your call…');
  });
});

describe('the call page: a call that ends after they joined', () => {
  it.each<CallReason>(['load_failed', 'join_error', 'closed'])(
    'a fatal %s after joining is leaving: left once, never a join failure',
    async (reason) => {
      await started();
      emit({ kind: 'joined' });
      emit({ kind: 'failed', reason });
      expect(
        screen.getByRole('heading', { level: 1, name: 'You left the call' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Rejoin call' })).toBeInTheDocument();
      emit({ kind: 'left' });
      expect(reports()).toEqual([{ outcome: 'joined' }, { outcome: 'left' }]);
      expect(sentry).not.toHaveBeenCalled();
      expect(tracked).not.toHaveBeenCalledWith('session_call_error', expect.anything());
    },
  );

  it('Daily’s left-meeting before its error: still left once', async () => {
    await started();
    emit({ kind: 'joined' });
    const f = frame();
    act(() => f.listener!({ kind: 'left' }));
    act(() => f.listener!({ kind: 'failed', reason: 'load_failed' }));
    expect(reports()).toEqual([{ outcome: 'joined' }, { outcome: 'left' }]);
    expect(sentry).not.toHaveBeenCalled();
  });

  it('leaving the page after joining reports left once, kept alive', async () => {
    const { unmount } = await started();
    emit({ kind: 'joined' });
    unmount();
    expect(reports()).toEqual([{ outcome: 'joined' }, { outcome: 'left' }]);
    const left = net.post.mock.calls.at(-1)![1];
    expect(left.keepalive).toBe(true);
  });

  it('the tab closing (pagehide) reports left once, and unmounting after adds nothing', async () => {
    const { unmount } = await started();
    emit({ kind: 'joined' });
    act(() => void window.dispatchEvent(new Event('pagehide')));
    act(() => void window.dispatchEvent(new Event('pagehide')));
    unmount();
    expect(reports()).toEqual([{ outcome: 'joined' }, { outcome: 'left' }]);
    expect(net.post.mock.calls.at(-1)![1].keepalive).toBe(true);
  });

  it('never joined: leaving the page or the tab reports nothing', async () => {
    const { unmount } = await started();
    act(() => void window.dispatchEvent(new Event('pagehide')));
    unmount();
    expect(reports()).toEqual([]);
  });

  it('Leave call, then the page going: left once', async () => {
    const { user, unmount } = await started();
    emit({ kind: 'joined' });
    await user.click(screen.getByRole('link', { name: 'Go to Bookings' }));
    await user.click(screen.getByRole('button', { name: 'Leave call' }));
    unmount();
    expect(reports()).toEqual([{ outcome: 'joined' }, { outcome: 'left' }]);
  });
});

describe('the call page: Session info', () => {
  it('desktop: open beside the call, with who is in it; the toggle and close hide it', async () => {
    h.viewer = MENTEE;
    const { user } = await started();
    const panel = screen.getByRole('complementary', { name: 'Session info' });
    expect(within(panel).getByText('In this call')).toBeInTheDocument();
    expect(within(panel).getByText('Quick guide')).toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: 'Close session info' }));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Session info' });
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('phone: no header; Info opens the sheet once the call shows', async () => {
    h.phone = true;
    const { user } = await started();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    emit({ kind: 'joined' });
    await user.click(screen.getByRole('button', { name: 'Session info' }));
    expect(screen.getByRole('dialog', { name: 'Session info' })).toHaveTextContent('In this call');
  });
});

describe('the call page: the token stays in memory', () => {
  it('never in the page, storage, analytics, Sentry or the console', async () => {
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
      vi.spyOn(console, m),
    );
    const { user } = await started();
    emit({ kind: 'loaded' });
    emit({ kind: 'joined' });
    await user.click(screen.getByRole('link', { name: 'Go to Bookings' }));
    await user.click(screen.getByRole('button', { name: 'Stay in the call' }));
    emit({ kind: 'failed', reason: 'load_failed' });
    expect(frame().join).toHaveBeenCalledWith(ROOM, TOKEN);
    const everywhere = [
      document.documentElement.outerHTML,
      document.title,
      window.location.href,
      JSON.stringify({ ...window.localStorage }),
      JSON.stringify({ ...window.sessionStorage }),
      JSON.stringify(tracked.mock.calls),
      JSON.stringify(sentry.mock.calls.map((c) => String((c as unknown[])[0]))),
      JSON.stringify(reports()),
      ...logs.flatMap((s) => s.mock.calls.map((c) => c.map(String).join(' '))),
    ].join('\n');
    expect(everywhere).not.toContain(TOKEN);
  });
});

describe('the call page: when the call won’t open for someone (decision 392)', () => {
  beforeEach(() => vi.setSystemTime(at('17:05:00')));
  /** Amara's call isn't opening; this viewer is in the room. */
  const stuck = (trouble: boolean | null = true) => troubleRoom('other', { trouble });
  const region = () => document.querySelector('p.sr-only[role="status"]');
  const MOVE = 'Move to Google Meet (opens in a new tab)';
  const moveLink = () => screen.queryByRole('link', { name: MOVE });
  const movedHeading = () =>
    screen.getByRole('heading', { name: 'This session moved to Google Meet' });

  it('a card over the call offers Google Meet, said once by the page, and takes no focus', async () => {
    h.room = remote(stuck());
    const { user } = await started();
    expect(moveLink()).toBeNull();
    emit({ kind: 'joined' });
    expect(screen.getByText('Amara can’t get into the call')).toBeInTheDocument();
    expect(screen.getByText('Move to Google Meet, and we’ll tell Amara.')).toBeInTheDocument();
    expect(region()).toHaveTextContent(
      'Amara can’t get into the call. Move to Google Meet, and we’ll tell Amara.',
    );
    const link = moveLink()!;
    expect(link).toHaveAttribute('href', '/sessions/b1/meet');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).not.toHaveFocus();
    // Their row in Session info.
    expect(screen.getByText('Can’t get in')).toBeInTheDocument();
    // They aren't in the call: no confirm, straight to the new tab.
    await user.click(link);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(tracked).toHaveBeenCalledWith('session_move_to_meet', { session_id: 'b1' });
  });

  it('Dismiss hides the card until the state changes', async () => {
    h.room = remote(stuck());
    const { user, rerender } = await started();
    emit({ kind: 'joined' });
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(moveLink()).toBeNull();
    // Focus goes with the card to the call area, not the page body.
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Video call' }));
    rerender(<CallScreen id="b1" />);
    expect(moveLink()).toBeNull();
    h.room = remote(stuck(false));
    rerender(<CallScreen id="b1" />);
    h.room = remote(stuck());
    rerender(<CallScreen id="b1" />);
    expect(moveLink()).toBeInTheDocument();
  });

  it('polls with the other person stuck never remake the frame', async () => {
    const { rerender } = await started();
    emit({ kind: 'joined' });
    for (const t of [true, false, true, null]) {
      h.room = remote(stuck(t));
      rerender(<CallScreen id="b1" />);
    }
    expect(daily.frames).toHaveLength(1);
    expect(frame().destroy).not.toHaveBeenCalled();
    expect(tokenCalls()).toHaveLength(1);
  });

  it('moved: leaves the call, says where it went, and joins Google Meet in a new tab', async () => {
    h.room = remote(stuck());
    const { rerender } = await started();
    emit({ kind: 'joined' });
    h.room = remote(movedRoom());
    rerender(<CallScreen id="b1" />);
    expect(frame().destroy).toHaveBeenCalled();
    expect(reports()).toEqual([{ outcome: 'joined' }, { outcome: 'left' }]);
    expect(net.post.mock.calls.at(-1)![1].keepalive).toBe(true);
    expect(movedHeading()).toBeInTheDocument();
    // This page saw Amara's trouble, so it says whose.
    expect(
      screen.getByText('Amara couldn’t get into the EduFurther call. Join on Google Meet.'),
    ).toBeInTheDocument();
    const join = screen.getByRole('link', { name: 'Join on Google Meet (opens in a new tab)' });
    expect(join).toHaveAttribute('href', '/sessions/b1/enter');
    expect(join).toHaveAttribute('target', '_blank');
    // Not sent away to the session page, as a Meet session otherwise is.
    expect(replace).not.toHaveBeenCalled();
    expect(document.title).toBe(
      'Moved to Google Meet · Call · 1:1 call with Amara Okafor · EduFurther',
    );
    expect(moveLink()).toBeNull();
    const panel = screen.getByRole('complementary', { name: 'Session info' });
    expect(panel).toHaveTextContent('Gbenga Ogundipe (you)Not here yet');
    expect(within(panel).queryByText('Here now')).toBeNull();
  });

  it('moved in the installed iPhone app: Join on Google Meet goes to Safari, in this window', async () => {
    h.safari = true;
    h.room = remote(movedRoom());
    render(<CallScreen id="b1" />);
    const join = screen.getByRole('link', { name: 'Join on Google Meet' });
    expect(join).toHaveAttribute('href', '/sessions/b1/enter?open=safari');
    expect(join).not.toHaveAttribute('target');
  });

  it('moved, and the session is over: back to the session page, as any other venue', () => {
    vi.setSystemTime(at('17:40:00'));
    h.room = remote(movedRoom(undefined, { status: 'completed' }));
    render(<CallScreen id="b1" />);
    expect(replace).toHaveBeenCalledWith('/sessions/b1');
  });

  it('moved while the backend still says daily: the frame closes all the same', async () => {
    const { rerender } = await started();
    emit({ kind: 'joined' });
    const d = movedRoom();
    h.room = remote({ ...d, booking: { ...d.booking, provider: 'daily' } });
    rerender(<CallScreen id="b1" />);
    expect(frame().destroy).toHaveBeenCalled();
    expect(movedHeading()).toBeInTheDocument();
  });

  it('the call didn’t load and a move is on offer: Move asks first while Amara is in the call', async () => {
    h.room = remote(troubleRoom('mine'));
    const { user } = await started();
    emit({ kind: 'failed', reason: 'load_failed' });
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    await user.click(moveLink()!);
    const dialog = screen.getByRole('alertdialog', { name: 'Move to Google Meet in a new tab?' });
    expect(dialog).toHaveTextContent(
      'Amara is in the EduFurther call now. If you move, we’ll ask Amara to join you on Google Meet.',
    );
    const confirm = within(dialog).getByRole('link', { name: MOVE });
    expect(confirm).toHaveAttribute('href', '/sessions/b1/meet');
    expect(confirm).toHaveAttribute('target', '_blank');
    // Never got into the call, so nothing to stay in.
    await user.click(within(dialog).getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(tracked).not.toHaveBeenCalledWith('session_move_to_meet', expect.anything());
  });

  it('with no trouble on either side, a failure offers no move', async () => {
    await started();
    emit({ kind: 'failed', reason: 'load_failed' });
    expect(moveLink()).toBeNull();
  });
});
