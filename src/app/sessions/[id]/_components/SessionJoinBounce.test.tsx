import { act, render, screen } from '@testing-library/react';
import {
  h,
  remote,
  sessionRoom,
  setSearch,
  setupSessionJoinHarness,
  at,
} from './sessionJoin.harness';
import { SessionJoinScreen } from './SessionJoinScreen';
import { BOUNCE_MS } from './useJoinBounce';

// Join's call tab closing by itself (the 11 Dec Android incident), and a
// repeated "no way in": the line under Join, the button, and what is said.
// Shares sessionJoin.harness with the other SessionJoin test files.

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/track', () => ({ track }));
// The installed iPhone app, where a Meet join opens in this window (ADR 0013).
const standalone = vi.hoisted(() => ({ safari: false }));
vi.mock('@/lib/utils/standalone', async (orig) => ({
  ...(await orig<typeof import('@/lib/utils/standalone')>()),
  canHandOffToSafari: () => standalone.safari,
}));

// The setup lock's flags, switchable per test (lockedPage.harness).
vi.mock('@/lib/config/auth', async (orig) =>
  (await import('@/app/_shell/lockedPage.harness')).authFlags(await orig()),
);
vi.mock('next/navigation', async () => (await import('./sessionJoin.harness')).mocks.navigation());
vi.mock('@/lib/utils/replaceQuery', async () =>
  (await import('./sessionJoin.harness')).mocks.replaceQuery(),
);
vi.mock('@/lib/api/data/viewer', async () =>
  (await import('./sessionJoin.harness')).mocks.viewer(),
);
vi.mock('@/lib/api/data/sessionRoom', async () =>
  (await import('./sessionJoin.harness')).mocks.sessionRoom(),
);
vi.mock('@/lib/api/data/sessionAnswers', async () =>
  (await import('./sessionJoin.harness')).mocks.sessionAnswers(),
);
vi.mock('@/lib/api/data/bookingActions', async () =>
  (await import('./sessionJoin.harness')).mocks.bookingActions(),
);
vi.mock('@/lib/api/data/moveSession', async () =>
  (await import('./sessionJoin.harness')).mocks.moveSession(),
);
vi.mock('@/lib/api/data/booking', async (orig) =>
  (await import('./sessionJoin.harness')).mocks.booking(await orig()),
);
vi.mock('@/lib/api/data/reviewableSessions', async () =>
  (await import('./sessionJoin.harness')).mocks.reviewableSessions(),
);
vi.mock('@/lib/api/data/reviewWrite', async () =>
  (await import('./sessionJoin.harness')).mocks.reviewWrite(),
);
vi.mock('@/app/_reviews/ReviewDialog', async () =>
  (await import('./sessionJoin.harness')).mocks.reviewDialog(),
);
vi.mock('@/app/_shell/BookingLauncher/BookingLauncher', async () =>
  (await import('./sessionJoin.harness')).mocks.bookingLauncher(),
);
vi.mock('@/lib/api/data/privateFiles', async () =>
  (await import('./sessionJoin.harness')).mocks.privateFiles(),
);
vi.mock('@/lib/api/data/missedReason', async () =>
  (await import('./sessionJoin.harness')).mocks.missedReason(),
);

setupSessionJoinHarness();

let visibility: DocumentVisibilityState = 'visible';
function show(state: DocumentVisibilityState) {
  visibility = state;
  document.dispatchEvent(new Event('visibilitychange'));
}
beforeEach(() => {
  standalone.safari = false;
  visibility = 'visible';
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
});

const NEW_TAB = 'Join session (opens in a new tab)';
const BOUNCED = 'The call didn’t open. Press Join to try again.';
const AGAIN = 'The call still didn’t open. Join in this tab instead.';

function renderAt(time: string) {
  vi.setSystemTime(at(time));
  return render(<SessionJoinScreen id="b1" />);
}
const visible = (text: string) => screen.queryByText(text, { selector: 'p:not(.sr-only)' });
const srStatus = () => screen.getAllByRole('status').find((el) => el.className === 'sr-only')!;

/** Press Join (no navigation in jsdom), the new tab takes over, back after `ms`. */
function pressAndReturn(name: string, ms: number) {
  const join = screen.getByRole('link', { name });
  join.addEventListener('click', (e) => e.preventDefault());
  act(() => join.click());
  act(() => show('hidden'));
  act(() => void vi.advanceTimersByTime(ms));
  act(() => show('visible'));
}

describe('Join’s tab came straight back', () => {
  it('the first time: the line says so, the button and its hint stay', () => {
    renderAt('16:56:00');
    const hintOf = () => screen.getByRole('link', { name: /^Join/ }).nextElementSibling;
    const hint = hintOf()!.textContent;
    expect(hint).toBeTruthy();
    pressAndReturn(NEW_TAB, 1400);
    expect(visible(BOUNCED)).toBeVisible();
    expect(srStatus()).toHaveTextContent(BOUNCED);
    const join = screen.getByRole('link', { name: NEW_TAB });
    expect(join).toHaveAttribute('target', '_blank');
    expect(hintOf()).toHaveTextContent(hint!);
    expect(screen.queryByText('Still stuck?')).not.toBeInTheDocument();
  });

  it('the second time: Join in this tab, same link, and the support line', () => {
    renderAt('16:56:00');
    pressAndReturn(NEW_TAB, 1400);
    pressAndReturn(NEW_TAB, 3000);
    const join = screen.getByRole('link', { name: 'Join in this tab' });
    expect(join).toHaveAttribute('href', '/sessions/b1/enter');
    expect(join).not.toHaveAttribute('target');
    expect(visible(BOUNCED)).toBeNull();
    expect(visible(AGAIN)).toBeVisible();
    expect(screen.getByText('Still stuck?')).toBeVisible();
    // Two support links now: the line's and the card's own, the same email.
    const [line, card] = screen.getAllByRole('link', { name: 'Contact support' });
    expect(line!.getAttribute('href')).toMatch(/^mailto:support@edufurther\.org\?/);
    expect(line!.getAttribute('href')).toBe(card!.getAttribute('href'));
    expect(srStatus()).toHaveTextContent(`${AGAIN} Still stuck? Contact support.`);
    // Said once: the visible line is not a second live region.
    expect(
      screen.getAllByRole('status').filter((el) => el.textContent?.includes(AGAIN)),
    ).toHaveLength(1);
  });

  it('in this tab, a press is not watched: the page itself goes', () => {
    renderAt('16:56:00');
    pressAndReturn(NEW_TAB, 1400);
    pressAndReturn(NEW_TAB, 1400);
    pressAndReturn('Join in this tab', 1000);
    // The press cleared the line, and no third bounce put one back.
    expect(visible(AGAIN)).toBeNull();
    expect(screen.getByRole('link', { name: 'Join in this tab' })).toBeVisible();
  });

  it('the hint under Join never changes, even in this tab', () => {
    renderAt('16:56:00');
    const hint = screen.getByRole('link', { name: NEW_TAB }).nextElementSibling!.textContent;
    pressAndReturn(NEW_TAB, 1400);
    pressAndReturn(NEW_TAB, 1400);
    expect(
      screen.getByRole('link', { name: 'Join in this tab' }).nextElementSibling,
    ).toHaveTextContent(hint!);
  });

  it('each bounce is said once, as a new message', () => {
    renderAt('16:56:00');
    pressAndReturn(NEW_TAB, 1000);
    const first = srStatus().firstElementChild;
    expect(first).toHaveTextContent(BOUNCED);
    act(() => void vi.advanceTimersByTime(10_000));
    expect(srStatus().firstElementChild).toBe(first);
    pressAndReturn(NEW_TAB, 1000);
    expect(srStatus().firstElementChild).not.toBe(first);
  });

  it('back later than 5 s (after the call): nothing new', () => {
    renderAt('16:56:00');
    pressAndReturn(NEW_TAB, BOUNCE_MS + 30_000);
    expect(visible(BOUNCED)).toBeNull();
    expect(srStatus()).toBeEmptyDOMElement();
    expect(screen.getByRole('link', { name: NEW_TAB })).toBeVisible();
  });

  it('no return within 5 s: the call opened, so the count and the line clear', () => {
    renderAt('16:56:00');
    pressAndReturn(NEW_TAB, 1000);
    expect(visible(BOUNCED)).toBeVisible();
    const join = screen.getByRole('link', { name: NEW_TAB });
    act(() => join.click());
    act(() => show('hidden'));
    act(() => void vi.advanceTimersByTime(BOUNCE_MS));
    act(() => show('visible'));
    expect(visible(BOUNCED)).toBeNull();
    // Counting starts again: the next quick return is a first bounce.
    pressAndReturn(NEW_TAB, 1000);
    expect(visible(BOUNCED)).toBeVisible();
    expect(screen.getByRole('link', { name: NEW_TAB })).toBeVisible();
  });

  it('the installed iPhone app’s Meet join (this window already) is never watched', () => {
    standalone.safari = true;
    h.room = remote(sessionRoom({}, {}, 'google_meet'));
    renderAt('16:56:00');
    const join = screen.getByRole('link', { name: 'Join on Google Meet' });
    expect(join).toHaveAttribute('href', '/sessions/b1/enter?open=safari');
    expect(join).not.toHaveAttribute('target');
    pressAndReturn('Join on Google Meet', 1000);
    pressAndReturn('Join on Google Meet', 1000);
    expect(visible(BOUNCED)).toBeNull();
    expect(visible(AGAIN)).toBeNull();
    expect(screen.getByRole('link', { name: 'Join on Google Meet' })).toBeVisible();
  });
});

describe('a second “no way in” on the same page', () => {
  const NOLINK = 'There’s no way into this call right now. Try again in a moment.';
  const NOLINK_AGAIN = 'There’s still no way into this call. Contact support and we’ll get you in.';

  it('the first keeps today’s line; the second sends them to support', () => {
    h.search = new URLSearchParams('enter=nolink');
    renderAt('16:56:00');
    expect(visible(NOLINK)).toBeVisible();
    expect(screen.getAllByRole('link', { name: 'Contact support' })).toHaveLength(1);
    // The parameter went (the page's clean-up), and the count survived it.
    expect(h.search.get('enter')).toBeNull();
    act(() => setSearch('enter=nolink'));
    expect(visible(NOLINK)).toBeNull();
    expect(visible(NOLINK_AGAIN)).toBeVisible();
    expect(srStatus()).toHaveTextContent(NOLINK_AGAIN);
    const [line, card] = screen.getAllByRole('link', { name: 'Contact support' });
    expect(line!.getAttribute('href')).toBe(card!.getAttribute('href'));
    // The sentence already says why: no "Still stuck?" before the link.
    expect(screen.queryByText('Still stuck?')).not.toBeInTheDocument();
  });

  const KEY = 'ef-join-nolink:b1';
  const seed = (n: number, ageMs: number) =>
    window.localStorage.setItem(KEY, JSON.stringify({ n, at: Date.now() - ageMs }));

  it('counts across page lives: a nolink seen in another tab makes this one the second', () => {
    vi.setSystemTime(at('16:56:00'));
    seed(1, 60_000);
    h.search = new URLSearchParams('enter=nolink');
    renderAt('16:56:00');
    expect(visible(NOLINK_AGAIN)).toBeVisible();
    expect(srStatus()).toHaveTextContent(NOLINK_AGAIN);
    expect(JSON.parse(window.localStorage.getItem(KEY)!)).toMatchObject({ n: 2 });
  });

  it('an entry older than 15 minutes is ignored and overwritten', () => {
    vi.setSystemTime(at('16:56:00'));
    seed(4, 16 * 60_000);
    h.search = new URLSearchParams('enter=nolink');
    renderAt('16:56:00');
    expect(visible(NOLINK)).toBeVisible();
    expect(JSON.parse(window.localStorage.getItem(KEY)!)).toEqual({
      n: 1,
      at: at('16:56:00').getTime(),
    });
  });

  it('storage that throws behaves as no count: today’s line, nothing breaks', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    h.search = new URLSearchParams('enter=nolink');
    renderAt('16:56:00');
    expect(visible(NOLINK)).toBeVisible();
    act(() => setSearch('enter=nolink'));
    expect(visible(NOLINK)).toBeVisible();
    expect(visible(NOLINK_AGAIN)).toBeNull();
  });

  it('a press that opens the call clears the count', () => {
    vi.setSystemTime(at('16:56:00'));
    seed(1, 60_000);
    renderAt('16:56:00');
    const join = screen.getByRole('link', { name: NEW_TAB });
    join.addEventListener('click', (e) => e.preventDefault());
    act(() => join.click());
    act(() => show('hidden'));
    act(() => void vi.advanceTimersByTime(BOUNCE_MS));
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it('a nolink another tab records after the press is kept', () => {
    renderAt('16:56:00');
    const join = screen.getByRole('link', { name: NEW_TAB });
    join.addEventListener('click', (e) => e.preventDefault());
    act(() => join.click());
    act(() => show('hidden'));
    act(() => void vi.advanceTimersByTime(1000));
    window.localStorage.setItem(KEY, JSON.stringify({ n: 1, at: Date.now() }));
    act(() => void vi.advanceTimersByTime(BOUNCE_MS));
    expect(window.localStorage.getItem(KEY)).not.toBeNull();
  });

  it('the session ending clears the count', () => {
    vi.setSystemTime(at('17:31:00'));
    seed(1, 60_000);
    renderAt('17:31:00');
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it('another problem in between does not count as a no link', () => {
    h.search = new URLSearchParams('enter=failed');
    renderAt('16:56:00');
    act(() => setSearch('enter=nolink'));
    expect(visible(NOLINK)).toBeVisible();
  });
});
