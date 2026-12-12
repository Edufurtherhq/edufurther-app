import { lobbyModel, type LobbyInput } from './lobbyModel';
import { at, sessionRoom } from './sessionJoin.harness';

// Join's way in after its new tab closed by itself twice (useJoinBounce).
const input = (over: Partial<LobbyInput> = {}): LobbyInput => ({
  room: sessionRoom(),
  phase: 'soon',
  now: at('16:56:00'),
  timeZone: 'Africa/Lagos',
  enterHref: '/sessions/b1/enter',
  pageUrl: 'https://app.test/sessions/b1',
  ...over,
});
const joinOf = (over: Partial<LobbyInput> = {}) => {
  const join = lobbyModel(input(over)).join;
  if (!join?.enabled) throw new Error('Join is not open');
  return join;
};

describe('lobbyModel: Join in this tab', () => {
  it('a new tab by default', () => {
    const join = joinOf();
    expect(join.label).toBe('Join session');
    expect(join.sameWindow).toBeUndefined();
  });

  it('after two bounces: "Join in this tab", the same link, the same hint', () => {
    const before = joinOf();
    const join = joinOf({ inThisTab: true });
    expect(join).toMatchObject({
      label: 'Join in this tab',
      sameWindow: true,
      href: '/sessions/b1/enter',
      hint: before.hint,
    });
  });

  it('the same for Rejoin, and the iPhone app keeps its Safari link', () => {
    const joined = sessionRoom({}, { joinedAt: '2026-10-04T17:01:00Z' });
    expect(joinOf({ room: joined, phase: 'ongoing', now: at('17:05:00') }).label).toBe(
      'Rejoin call',
    );
    expect(
      joinOf({ room: joined, phase: 'ongoing', now: at('17:05:00'), inThisTab: true }).label,
    ).toBe('Join in this tab');
    const meet = sessionRoom({}, {}, 'google_meet');
    const join = joinOf({
      room: meet,
      inSafari: true,
      inThisTab: true,
      enterHref: '/sessions/b1/enter?open=safari',
    });
    expect(join).toMatchObject({ sameWindow: true, href: '/sessions/b1/enter?open=safari' });
  });

  it('a locked Join is untouched', () => {
    const join = lobbyModel(
      input({ phase: 'upcoming', now: at('15:00:00'), inThisTab: true }),
    ).join;
    expect(join?.enabled).toBe(false);
  });
});
