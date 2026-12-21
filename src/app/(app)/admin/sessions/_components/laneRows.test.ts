import { SESSION_EVENTS } from '@/lib/copy/adminSessions';
import { laneRows, type LaneRow } from './laneRows';
import {
  ZONE,
  amara,
  awaitingDetail,
  completedDetail,
  detail,
  event,
  noShowDetail,
  stay,
  tunde,
} from './sessionTestFixtures';

const titles = (rows: ReturnType<typeof laneRows>) =>
  rows.map((r) =>
    r.kind === 'pill' ? `pill:${r.title}` : `${r.mentee?.title ?? '-'} | ${r.mentor?.title ?? '-'}`,
  );

const at = (rows: LaneRow[], i: number): LaneRow => {
  const r = rows[i];
  if (!r) throw new Error(`no row ${i}`);
  return r;
};
const lineOf = (r: LaneRow, p: 'mentee' | 'mentor') => {
  const card = r.kind === 'lanes' ? r[p] : undefined;
  return card?.kind === 'event' ? card.line : undefined;
};
const toneOf = (r: LaneRow) => (r.kind === 'pill' ? r.tone : undefined);

describe('laneRows', () => {
  it('a no-show: events in time order, a placeholder beside the mentee’s Join', () => {
    const rows = laneRows(noShowDetail(), ZONE);
    expect(titles(rows)).toEqual([
      'Requested | -',
      '- | Accepted',
      '- | Moved',
      'Pressed Join | Didn’t press Join',
      'pill:Settled as no-show',
      '- | Gave a reason',
    ]);
    const lane = (i: number, p: 'mentee' | 'mentor') => lineOf(at(rows, i), p);
    expect(lane(1, 'mentor')).toBe('5.5 h after the request');
    expect(lane(2, 'mentor')).toBe('From Mon, Dec 14, 4:00 pm. A calendar clash.');
    expect(lane(3, 'mentee')).toBe('Stayed 13 min');
    expect(lane(5, 'mentor')).toBe('Technical problem. “My power went out and my phone died.”');
    expect(toneOf(at(rows, 4))).toBe('danger');
  });

  it('each row reads as one line naming the actor and time', () => {
    const rows = laneRows(noShowDetail(), ZONE);
    expect(at(rows, 1).label).toBe(
      'Mentor, Accepted, Thu, Dec 10, 2:40 pm, 5.5 h after the request',
    );
    expect(at(rows, 3).label).toBe(
      'Mentee, Pressed Join, Tue, Dec 15, 4:01 pm, Stayed 13 min. Mentor, Didn’t press Join',
    );
    expect(at(rows, 4).label).toBe('System, Settled as no-show, Tue, Dec 15, 5:15 pm');
  });

  it('neither joined: both placeholders on one row just before the settle pill', () => {
    const d = detail({
      status: 'noShow',
      mentee: stay(amara({ attendance: 'noShow' })),
      mentor: stay(tunde({ attendance: 'noShow' })),
      events: [
        event({ kind: 'accepted', actor: 'mentor', at: '2026-12-10T10:00:00Z' }),
        event({ kind: 'settled_no_show', actor: 'system', at: '2026-12-15T16:15:00Z' }),
      ],
    });
    const rows = laneRows(d, ZONE);
    expect(titles(rows)).toEqual([
      '- | Accepted',
      'Didn’t press Join | Didn’t press Join',
      'pill:Settled as no-show',
    ]);
    expect(at(rows, 1).time).toBeNull();
  });

  it('a party who pressed Join gets no placeholder, even marked no-show', () => {
    const d = noShowDetail();
    d.mentor.joinedAt = '2026-12-15T15:30:00Z';
    expect(titles(laneRows(d, ZONE))).toContain('Pressed Join | -');
  });

  it('completed: instant booking is a neutral pill, a Join with no measured stay is bare', () => {
    const d = completedDetail();
    d.mentor.minutesInRoom = null;
    const rows = laneRows(d, ZONE);
    expect(titles(rows)).toEqual([
      'pill:Booked straight away',
      'Pressed Join | -',
      '- | Pressed Join',
      'pill:Settled as completed',
    ]);
    expect(toneOf(at(rows, 0))).toBe('neutral');
    expect(toneOf(at(rows, 3))).toBe('success');
    expect(lineOf(at(rows, 2), 'mentor')).toBeNull();
  });

  it('awaiting approval: the request with the mentee’s message, no placeholders', () => {
    const rows = laneRows(awaitingDetail(), ZONE);
    expect(titles(rows)).toEqual(['Requested | -']);
    expect(lineOf(at(rows, 0), 'mentee')).toBe(
      '“I have offers from two schools and need help choosing.”',
    );
  });

  it('an admin’s cancel is a pill, not a lane card', () => {
    const d = detail({
      status: 'cancelled',
      events: [
        event({
          kind: 'cancelled',
          actor: 'admin',
          at: '2026-12-11T10:00:00Z',
          reasonCode: 'admin_action',
        }),
      ],
    });
    const r = at(laneRows(d, ZONE), 0);
    expect(r.kind).toBe('pill');
    expect(r.label).toBe('Admin, Canceled, Fri, Dec 11, 11:00 am, Changed by an admin.');
  });

  it('events arrive in any order: rows follow time, ties keep the server’s order', () => {
    const d = noShowDetail();
    const sorted = laneRows(d, ZONE).map((r) => r.label);
    const shuffled = { ...d, events: [...d.events].reverse() };
    // Reversed input, same instants: identical rows.
    expect(laneRows(shuffled, ZONE).map((r) => r.label)).toEqual(sorted);
    const tie = detail({
      events: [
        event({ kind: 'joined', actor: 'mentor', at: '2026-12-15T15:00:00Z' }),
        event({ kind: 'joined', actor: 'mentee', at: '2026-12-15T15:00:00Z' }),
      ],
    });
    expect(titles(laneRows(tie, ZONE))).toEqual(['- | Pressed Join', 'Pressed Join | -']);
  });

  it('a repeat Join: the stay shows on the first only', () => {
    const d = completedDetail();
    d.events.splice(2, 0, event({ kind: 'joined', actor: 'mentee', at: '2026-12-15T15:20:00Z' }));
    const rows = laneRows(d, ZONE).filter((r) => r.kind === 'lanes' && r.mentee);
    expect(rows.map((r) => lineOf(r, 'mentee'))).toEqual(['Stayed 44 min', null]);
  });

  it('a move with no reason reads its old time alone; an admin’s move is a pill', () => {
    const d = detail({
      events: [
        event({
          kind: 'moved',
          actor: 'mentee',
          at: '2026-12-12T10:00:00Z',
          fromStartsAt: '2026-12-14T15:00:00Z',
        }),
        event({
          kind: 'moved',
          actor: 'admin',
          at: '2026-12-13T10:00:00Z',
          fromStartsAt: '2026-12-15T15:00:00Z',
          reasonCode: 'admin_action',
        }),
      ],
    });
    const rows = laneRows(d, ZONE);
    expect(lineOf(at(rows, 0), 'mentee')).toBe('From Mon, Dec 14, 4:00 pm');
    const pill = at(rows, 1);
    expect(pill.kind).toBe('pill');
    expect(pill.kind === 'pill' && pill.line).toBe(
      'From Tue, Dec 15, 4:00 pm. Changed by an admin.',
    );
  });

  it('a Join while still in the room reads "In the room now"; a finished stay wins', () => {
    const live = detail({
      status: 'confirmed',
      mentee: stay(amara(), { joinedAt: '2026-12-15T15:01:00Z', inRoom: true }),
      events: [event({ kind: 'joined', actor: 'mentee', at: '2026-12-15T15:01:00Z' })],
    });
    expect(lineOf(at(laneRows(live, ZONE), 0), 'mentee')).toBe('In the room now');
    live.mentee.minutesInRoom = 9;
    expect(lineOf(at(laneRows(live, ZONE), 0), 'mentee')).toBe('Stayed 9 min');
  });

  it('a missed reason with no note reads the code alone, from the party when the event lacks it', () => {
    const d = detail({
      mentor: stay(tunde(), {
        missedReason: { code: 'forgot', note: null, sentAt: '2026-12-16T09:00:00Z' },
      }),
      events: [event({ kind: 'missed_reason_given', actor: 'mentor', at: '2026-12-16T09:00:00Z' })],
    });
    expect(lineOf(at(laneRows(d, ZONE), 0), 'mentor')).toBe('Forgot the time');
  });

  it('an event with no actor is a pill whose label has no actor', () => {
    const d = detail({
      events: [event({ kind: 'expired', actor: null, at: '2026-12-11T10:00:00Z' })],
    });
    const r = at(laneRows(d, ZONE), 0);
    expect(r.kind).toBe('pill');
    expect(r.label).toBe(`${SESSION_EVENTS.expired}, Fri, Dec 11, 11:00 am`);
  });

  it('a move to Google Meet sits in the mover’s lane, named', () => {
    const d = detail({
      events: [event({ kind: 'moved_to_meet', actor: 'mentee', at: '2026-12-11T10:00:00Z' })],
    });
    const r = at(laneRows(d, ZONE), 0);
    expect(r.kind).toBe('lanes');
    expect(r.kind === 'lanes' && r.mentee?.title).toBe(SESSION_EVENTS.moved_to_meet);
    expect(lineOf(r, 'mentee')).toBeNull();
  });
});
