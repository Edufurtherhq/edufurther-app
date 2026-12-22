import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { sampleParty } from '@/lib/utils/bookingTestFixtures';
import type { SessionRoom } from '@/types/booking';
import {
  at,
  h,
  movedRoom,
  remote,
  replaceQuery,
  sessionRoom,
  setupSessionJoinHarness,
  troubleRoom,
} from './sessionJoin.harness';
import { SessionJoinScreen, unsaid } from './SessionJoinScreen';

// When the EduFurther video call won't open (decision 392, Session Join.dc.html
// `trouble`, Option B): the card says it, flat, and offers Google Meet. Shares
// sessionJoin.harness with the other Session Join tests.

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/track', () => ({ track }));
beforeEach(() => track.mockClear());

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

// The tab title is the document's, shared by every test here.
beforeEach(() => {
  document.title = 'Your session · EduFurther';
});

// 17:05, inside the window (16:55–17:15) of the harness's 6:00 pm call.
function renderAt(room?: SessionRoom, time = '17:05:00') {
  if (room) h.room = remote(room);
  vi.setSystemTime(at(time));
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  return { user, ...render(<SessionJoinScreen id="b1" />) };
}
const heading = () => screen.getByRole('heading', { level: 2, name: /didn’t open/ });
const region = () => document.querySelector('p.sr-only[role="status"]');

const moveName = 'Move to Google Meet (opens in a new tab)';
const card = () => document.querySelector('main section')!;

describe('the call didn’t open for me', () => {
  it('says so in the card, with Try again and Google Meet under it', () => {
    renderAt(troubleRoom('mine'));
    expect(heading()).toHaveTextContent('The call didn’t open');
    expect(card()).toHaveTextContent(
      'Try again. If it still won’t open, you can move this session to Google Meet.',
    );
    // Not an alert: it arrives holding its text, so the LiveRegion says it as it starts.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const tryAgain = screen.getByRole('link', { name: 'Try again (opens in a new tab)' });
    expect(tryAgain).toHaveAttribute('href', '/sessions/b1/enter');
    expect(screen.getByText('Still not opening?')).toBeVisible();
    const move = screen.getByRole('link', { name: moveName });
    expect(move).toHaveAttribute('href', '/sessions/b1/meet');
    expect(screen.getByText('Opens Google Meet in a new tab.')).toBeVisible();
    // Who's where: me stuck, Amara in the call.
    expect(screen.getByText('Couldn’t get in')).toBeVisible();
    expect(screen.getByText('In the call')).toBeVisible();
    // The normal Join is gone.
    expect(screen.queryByRole('link', { name: /Join session/ })).not.toBeInTheDocument();
    expect(card().innerHTML).not.toMatch(/notice/i);
  });

  it('after two more tries in this browser, Google Meet comes first', async () => {
    const { user } = renderAt(troubleRoom('mine'));
    const tryAgain = () => screen.getByRole('link', { name: 'Try again (opens in a new tab)' });
    await user.click(tryAgain());
    expect(heading()).toHaveTextContent('The call didn’t open');
    await user.click(tryAgain());
    expect(heading()).toHaveTextContent('The call still didn’t open');
    expect(card()).toHaveTextContent('Move to Google Meet, and we’ll tell Amara.');
    expect(region()).toHaveTextContent(
      'The call still didn’t open. Move to Google Meet, and we’ll tell Amara.',
    );
    // The main button is the move now; Try again is the quiet line.
    const main = screen.getByRole('link', { name: moveName });
    expect(main).toHaveAttribute('href', '/sessions/b1/meet');
    expect(screen.getByText('Want to try EduFurther video once more?')).toBeVisible();
    expect(tryAgain()).toHaveAttribute('href', '/sessions/b1/enter');
    expect(track).toHaveBeenCalledWith('session_join_clicked', expect.anything());
  });

  it('the tries survive a reload and go once the call opens', () => {
    h.room = remote(troubleRoom('mine'));
    window.localStorage.setItem(
      'ef-join-trouble:b1',
      JSON.stringify({ n: 2, at: at('17:04:00').getTime() }),
    );
    const view = renderAt();
    expect(heading()).toHaveTextContent('The call still didn’t open');
    h.room = remote(sessionRoom({}, { entryTrouble: false, inRoom: true }));
    view.rerender(<SessionJoinScreen id="b1" />);
    expect(window.localStorage.getItem('ef-join-trouble:b1')).toBeNull();
  });

  it('a try counted more than 15 minutes ago is dropped from this device when read', () => {
    window.localStorage.setItem(
      'ef-join-trouble:b1',
      JSON.stringify({ n: 2, at: at('16:49:00').getTime() }),
    );
    renderAt(troubleRoom('mine'));
    expect(heading()).toHaveTextContent('The call didn’t open');
    expect(window.localStorage.getItem('ef-join-trouble:b1')).toBeNull();
  });

  it('Move asks first while Amara is in the call; Not now stays', async () => {
    const { user } = renderAt(troubleRoom('mine'));
    await user.click(screen.getByRole('link', { name: moveName }));
    const dialog = screen.getByRole('alertdialog', { name: 'Move to Google Meet in a new tab?' });
    expect(dialog).toHaveTextContent(
      'Amara is in the EduFurther call now. If you move, we’ll ask Amara to join you on Google Meet.',
    );
    const go = within(dialog).getByRole('link', { name: moveName });
    expect(go).toHaveAttribute('href', '/sessions/b1/meet');
    expect(go).toHaveAttribute('target', '_blank');
    expect(track).not.toHaveBeenCalledWith('session_move_to_meet', expect.anything());
    await user.click(within(dialog).getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: moveName }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('link', { name: moveName }));
    expect(track).toHaveBeenCalledWith('session_move_to_meet', { session_id: 'b1' });
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('with Amara not in the call, Move goes straight to the new tab', async () => {
    const { user } = renderAt(troubleRoom('mine', { otherInRoom: false }));
    await user.click(screen.getByRole('link', { name: moveName }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(track).toHaveBeenCalledWith('session_move_to_meet', { session_id: 'b1' });
    expect(screen.getByText('Not in the call yet')).toBeVisible();
  });
});

describe('the call didn’t open for me: said once', () => {
  it('is said through the page’s LiveRegion when it starts, not on first paint', () => {
    const view = renderAt(sessionRoom());
    h.room = remote(troubleRoom('mine'));
    view.rerender(<SessionJoinScreen id="b1" />);
    expect(region()).toHaveTextContent(
      'The call didn’t open. Try again. If it still won’t open, you can move this session to Google Meet.',
    );
  });

  it('a bounce and the card never say the same sentence twice', () => {
    const card = 'The call didn’t open. Try again. If it still won’t open, you can move it.';
    expect(unsaid('The call didn’t open. Press Join to try again.', card)).toBe(
      'Press Join to try again.',
    );
  });
});

describe('the call isn’t opening for the other person', () => {
  it('Join stays, and Google Meet is offered under it, with no confirm', async () => {
    const { user } = renderAt(troubleRoom('other'));
    expect(screen.getByRole('link', { name: 'Join session (opens in a new tab)' })).toBeVisible();
    expect(screen.getByText('Amara can’t get into the call.')).toBeVisible();
    expect(screen.getByText('Can’t get in')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: moveName }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('is said when it starts, not on first paint', () => {
    const view = renderAt(sessionRoom());
    h.room = remote(troubleRoom('other'));
    view.rerender(<SessionJoinScreen id="b1" />);
    expect(region()).toHaveTextContent('Amara can’t get into the call.');
  });
});

describe('moved to Google Meet', () => {
  const moved = (over: Partial<SessionRoom['booking']> = {}) =>
    movedRoom(
      undefined,
      { myJoinedAt: '2026-10-04T17:01:00Z', ...over },
      { joinedAt: '2026-10-04T17:01:00Z' },
    );

  it('stays green: the pill, the line, Join on Google Meet, and both not in the call yet', () => {
    renderAt(
      moved({
        other: sampleParty({
          id: 'amara',
          // Pressed on EduFurther video before the move: doesn't count.
          joinedAt: '2026-10-04T17:02:00Z',
        }),
      }),
    );
    expect(screen.getByText('Now on Google Meet')).toBeVisible();
    expect(screen.getByText('Sun, Oct 4 · 6:00 – 6:30 pm · Google Meet')).toBeVisible();
    // The clock stays, the time since the start; neutral: this page never saw whose call didn't open.
    expect(screen.getByText('In session')).toBeVisible();
    expect(screen.getByText('05:00')).toBeVisible();
    expect(screen.getByText('25 min left · The EduFurther call didn’t open')).toBeVisible();
    const join = screen.getByRole('link', { name: 'Join on Google Meet (opens in a new tab)' });
    expect(join).toHaveAttribute('href', '/sessions/b1/enter');
    expect(join).toHaveTextContent('Join on Google Meet ↗');
    expect(screen.getByText('Opens Google Meet in a new tab.')).toBeVisible();
    expect(screen.getAllByText('Not in the call yet')).toHaveLength(2);
    expect(document.title).toMatch(/^Moved to Google Meet · /);
  });

  it('names who couldn’t get in when this page saw it', () => {
    const view = renderAt(troubleRoom('other'));
    h.room = remote(moved());
    view.rerender(<SessionJoinScreen id="b1" />);
    expect(
      screen.getByText('25 min left · Amara couldn’t get into the EduFurther call'),
    ).toBeVisible();
    expect(document.querySelector('p.sr-only[role="status"]')).toHaveTextContent(
      'This session moved to Google Meet.',
    );
  });
});

describe('back from the move route', () => {
  it.each([
    ['nomove', 'This session can’t move to Google Meet right now. Try joining here again.'],
    ['movefailed', 'We couldn’t move this session to Google Meet. Try again in a moment.'],
    ['nomeet', 'This session can’t move to Google Meet. Contact support and we’ll help you meet.'],
    ['moveunknown', 'We couldn’t tell if this session moved. Refresh the page to check.'],
  ])('?enter=%s says why, once', (code, words) => {
    h.room = remote(troubleRoom('other'));
    h.search = new URLSearchParams(`enter=${code}`);
    renderAt();
    // Under the card, and said once by the page's live region.
    const seen = screen.getAllByText(words);
    expect(seen.filter((e) => !e.closest('.sr-only'))).toHaveLength(1);
    expect(replaceQuery).toHaveBeenCalledWith('/sessions/b1');
  });
});

describe('nothing changes without trouble', () => {
  it('a Daily session with no trouble draws the plain lobby', () => {
    renderAt(sessionRoom({}, { entryTrouble: false }));
    expect(screen.queryByText('Still not opening?')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: moveName })).not.toBeInTheDocument();
    expect(document.title).not.toMatch(/Moved to Google Meet/);
  });
});
