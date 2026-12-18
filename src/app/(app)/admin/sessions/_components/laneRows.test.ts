import { laneRows, type LaneRow } from './laneRows';
import {
  ZONE,
  awaitingDetail,
  completedDetail,
  detail,
  event,
  noShowDetail,
  stay,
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
    expect(lane(1, 'mentor')).toBe('5 h 28 min after the request');
    expect(lane(2, 'mentor')).toBe('From Mon, Dec 14, 4:00 pm. A calendar clash.');
    expect(lane(3, 'mentee')).toBe('Stayed 13 min');
    expect(lane(5, 'mentor')).toBe('“My power went out and my phone died.”');
    expect(toneOf(at(rows, 4))).toBe('danger');
  });

  it('each row reads as one line naming the actor and time', () => {
    const rows = laneRows(noShowDetail(), ZONE);
    expect(at(rows, 1).label).toBe(
      'Mentor, Accepted, Thu, Dec 10, 2:40 pm, 5 h 28 min after the request',
    );
    expect(at(rows, 3).label).toBe(
      'Mentee, Pressed Join, Tue, Dec 15, 4:01 pm, Stayed 13 min. Mentor, Didn’t press Join',
    );
    expect(at(rows, 4).label).toBe('System, Settled as no-show, Tue, Dec 15, 5:15 pm');
  });

  it('neither joined: both placeholders on one row just before the settle pill', () => {
    const d = detail({
      status: 'noShow',
      parties: {
        mentee: stay({ attendance: 'noShow' }),
        mentor: stay({ attendance: 'noShow' }),
      },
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
    d.parties.mentor.firstJoinAt = '2026-12-15T15:30:00Z';
    expect(titles(laneRows(d, ZONE))).toContain('Pressed Join | -');
  });

  it('completed: instant booking is a neutral pill, a Join with no measured stay is bare', () => {
    const d = completedDetail();
    d.parties.mentor.minutesInRoom = null;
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
});
