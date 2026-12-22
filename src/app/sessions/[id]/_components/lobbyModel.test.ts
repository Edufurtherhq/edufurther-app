import { sampleParty } from '@/lib/utils/bookingTestFixtures';
import {
  callStatus,
  isMine,
  lobbyModel,
  standingLook,
  standingOf,
  troubleOf,
  type LobbyInput,
  type Trouble,
} from './lobbyModel';
import { at, movedRoom, sessionRoom, troubleRoom } from './sessionJoin.harness';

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

describe('troubleOf and standingOf (decision 392)', () => {
  const stuckMe = troubleRoom('mine');
  const stuckOther = troubleRoom('other');
  const now = at('17:05:00');
  /** The lobby at 17:05, ongoing, in that trouble. */
  const model = (room: LobbyInput['room'], trouble: Trouble, over: Partial<LobbyInput> = {}) =>
    lobbyModel(input({ room, phase: 'ongoing', now, trouble, ...over }));

  it('mine, then mineAgain after two tries; only while Join is open to the end', () => {
    expect(troubleOf(stuckMe, 'ongoing', 0)).toBe('mine');
    expect(troubleOf(stuckMe, 'ongoing', 1)).toBe('mine');
    expect(troubleOf(stuckMe, 'ongoing', 2)).toBe('mineAgain');
    expect(troubleOf(stuckMe, 'upcoming', 0)).toBe('none');
    expect(troubleOf(stuckMe, 'completed', 0)).toBe('none');
  });

  it('the other person, and never on another venue or once they are in the room', () => {
    expect(troubleOf(stuckOther, 'ongoing', 0)).toBe('other');
    const meet = sessionRoom(
      { other: sampleParty({ entryTrouble: true }) },
      { entryTrouble: true },
      'google_meet',
    );
    expect(troubleOf(meet, 'ongoing', 0)).toBe('none');
    const inRoom = troubleRoom('other', { otherInRoom: true });
    expect(standingOf(inRoom.booking.other, inRoom)).toBe('here');
  });

  it('moved wins, and a press before the move no longer counts as joined', () => {
    const moved = movedRoom(undefined, {
      other: sampleParty({ joinedAt: '2026-10-04T17:02:00Z' }),
    });
    expect(troubleOf(moved, 'ongoing', 2)).toBe('moved');
    expect(standingOf(moved.booking.other, moved)).toBe('away');
    const after = { ...moved.booking.other, joinedAt: '2026-10-04T17:06:00Z' };
    expect(standingOf(after, moved)).toBe('joined');
  });

  it('standing: trouble, here, away', () => {
    expect(standingOf(stuckOther.booking.other, stuckOther)).toBe('trouble');
    expect(standingOf(sampleParty({ inRoom: true }), sessionRoom())).toBe('here');
    expect(standingOf(sampleParty({ inRoom: false }), sessionRoom())).toBe('away');
  });

  it('standingLook: one wording, each page its own word for not in the call', () => {
    const NOT_IN_CALL = 'Not in the call yet';
    expect(standingLook('here', NOT_IN_CALL)).toEqual({ words: 'Here now', tone: 'here' });
    expect(standingLook('joined', NOT_IN_CALL)).toEqual({ words: 'Joined', tone: 'joined' });
    expect(standingLook('trouble', NOT_IN_CALL, true).words).toBe('Couldn’t get in');
    expect(standingLook('trouble', NOT_IN_CALL).words).toBe('Can’t get in');
    expect(standingLook('away', NOT_IN_CALL).words).toBe('Not in the call yet');
    expect(standingLook('away', 'Not here yet').words).toBe('Not here yet');
  });

  it('isMine: either try count', () => {
    const all = ['mine', 'mineAgain', 'other', 'moved'] as const;
    expect(all.map((t) => isMine(t))).toEqual([true, true, false, false]);
  });

  it('the lobby: yellow for mine, blue for the other, green and the white pill once moved', () => {
    const move = { href: '/sessions/b1/meet' };
    const m = model(stuckMe, 'mine', { move });
    expect(m.ground).toBe('yellow');
    expect(m.clock).toBeNull();
    expect(m.troubleHead?.title).toBe('The call didn’t open');
    expect(m.quiet).toMatchObject({
      divider: 'warning',
      follow: move,
      linkLabel: 'Move to Google Meet ↗',
      caption: 'Opens Google Meet in a new tab.',
    });
    const o = model(stuckOther, 'other', { move });
    expect(o.ground).toBe('blue');
    expect(o.quiet).toMatchObject({ divider: 'info', lead: 'Amara can’t get into the call.' });
    const v = model(movedRoom(), 'moved', { movedWho: 'mine' });
    expect(v.ground).toBe('green');
    expect(v.status).toEqual({ tone: 'green', label: 'Now on Google Meet', onTint: true });
    // The "In session" clock stays, its line under it (Session Join.dc.html `trouble=moved`).
    expect(v.clock).toEqual({
      label: 'In session',
      value: '05:00',
      sub: '25 min left · You couldn’t get into the EduFurther call',
    });
    expect(v.join).toMatchObject({
      label: 'Join on Google Meet ↗',
      hint: 'Opens Google Meet in a new tab.',
    });
  });

  it('in the installed iPhone app: no arrow, and Safari’s words under every way to Meet', () => {
    const move = { href: '/sessions/b1/meet?open=safari', sameWindow: true };
    const again = model(stuckMe, 'mineAgain', { move });
    expect(again.join).toMatchObject({
      label: 'Move to Google Meet',
      sameWindow: true,
      hint: 'Opens Google Meet in Safari, where you’re signed in.',
    });
  });

  it('my trouble with no way in left (arrivals closed, never joined) draws nothing new', () => {
    const m = lobbyModel(
      input({
        // Never pressed Join: after 17:15 there is no way in to try again with.
        room: sessionRoom({}, { entryTrouble: true, inRoom: false }),
        phase: 'closed',
        now: at('17:20:00'),
        trouble: 'mine',
        move: { href: '/sessions/b1/meet' },
      }),
    );
    expect(m.troubleHead).toBeUndefined();
    expect(m.ground).toBe('green');
  });
});

describe('one phase rule for both pages (QA D2, D3, D6)', () => {
  it('callStatus: the session page’s pill before and during, "Ended" once it is over', () => {
    expect(callStatus('upcoming')).toEqual({ tone: 'blue', label: 'Upcoming' });
    expect(callStatus('soon')).toEqual({ tone: 'blue', label: 'Starting soon' });
    for (const p of ['ongoing', 'closed'] as const)
      expect(callStatus(p)).toEqual({ tone: 'green', label: 'Live now', live: true });
    // In the rejoin grace after the end, settled or not: never "Live now".
    for (const p of ['settling', 'completed', 'missed'] as const)
      expect(callStatus(p)).toEqual({ tone: 'neutral', label: 'Ended' });
    expect(callStatus('elsewhere')).toBeNull();
  });

  it('moved to Google Meet before the start: the countdown, never "In session 00:00"', () => {
    const m = lobbyModel(
      input({ room: movedRoom(), phase: 'soon', now: at('16:56:00'), trouble: 'moved' }),
    );
    expect(m.clock).toEqual({
      label: 'Starts in',
      value: '04:00',
      sub: 'The EduFurther call didn’t open',
    });
    // The soon ground, not the live one.
    expect(m.ground).toBe('blue');
    expect(m.status).toEqual({ tone: 'green', label: 'Now on Google Meet', onTint: true });
  });
});
