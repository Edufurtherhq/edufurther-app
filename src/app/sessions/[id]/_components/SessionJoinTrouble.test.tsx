import { render, screen } from '@testing-library/react';
import {
  at,
  h,
  remote,
  replaceQuery,
  sessionRoom,
  setupSessionJoinHarness,
} from './sessionJoin.harness';
import { SessionJoinScreen } from './SessionJoinScreen';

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

// 17:05, inside the window (16:55–17:15) of the harness's 6:00 pm call.
function renderAt(time = '17:05:00') {
  vi.setSystemTime(at(time));
  return render(<SessionJoinScreen id="b1" />);
}

describe('back from the move route', () => {
  it.each([
    ['nomove', 'This session can’t move to Google Meet right now. Try joining here again.'],
    ['movefailed', 'We couldn’t move this session to Google Meet. Try again in a moment.'],
    ['nomeet', 'This session can’t move to Google Meet. Contact support and we’ll help you meet.'],
    ['moveunknown', 'We couldn’t tell if this session moved. Refresh the page to check.'],
  ])('?enter=%s says why, once', (code, words) => {
    h.room = remote(sessionRoom());
    h.search = new URLSearchParams(`enter=${code}`);
    renderAt();
    // Under the card, and said once by the page's live region.
    const seen = screen.getAllByText(words);
    expect(seen.filter((e) => !e.closest('.sr-only'))).toHaveLength(1);
    expect(replaceQuery).toHaveBeenCalledWith('/sessions/b1');
  });
});
