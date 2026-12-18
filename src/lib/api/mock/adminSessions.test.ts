import {
  MOVED_FROM_ID,
  MOVED_TO_ID,
  mockSessionDetail,
  mockSessionRows,
  mockSessionsPage,
  mockSessionsSummary,
} from './adminSessions';

const NOW = new Date('2026-12-15T12:00:00Z');
const p = (q: Record<string, string> = {}) => new URLSearchParams(q);

describe('the session tracker mock', () => {
  it('holds every status, a deleted type and a deleted person', () => {
    const rows = mockSessionRows(NOW);
    expect(rows.length).toBeGreaterThanOrEqual(40);
    expect(new Set(rows.map((r) => r.status)).size).toBe(8);
    expect(rows.some((r) => r.session_type === null)).toBe(true);
    expect(rows.some((r) => r.mentee.deleted && r.mentee.email === null)).toBe(true);
  });

  it('counts every status, and respond_soon reads respond_by, else the start', () => {
    const s = mockSessionsSummary(p(), NOW)!;
    expect(Object.values(s.counts).reduce((a, b) => a + b, 0)).toBe(s.total);
    // One with respond_by 1.5 h away, one migrated (none) starting in 1.5 h.
    expect(s.respond_soon).toBe(2);
    expect(s.starting_soon).toBeGreaterThan(0);
  });

  it('pages by cursor in each sort, and refuses a cursor from another sort', () => {
    const first = mockSessionsPage(p({ limit: '25', sort: 'starts_soonest' }), NOW)!;
    expect(first.data).toHaveLength(25);
    const rest = mockSessionsPage(
      p({ limit: '25', sort: 'starts_soonest', cursor: first.next_cursor! }),
      NOW,
    )!;
    expect(rest.next_cursor).toBeNull();
    const all = [...first.data, ...rest.data].map((r) => r.starts_at);
    expect(all).toEqual([...all].sort());
    expect(
      mockSessionsPage(p({ sort: 'newest_booking', cursor: first.next_cursor! }), NOW),
    ).toBeNull();
  });

  it('filters by status, and q by name, email or a whole id (a moved chain finds its latest)', () => {
    const pending = mockSessionsPage(p({ status: 'pending_mentor_approval', limit: '50' }), NOW)!;
    expect(pending.data.every((r) => r.status === 'pending_mentor_approval')).toBe(true);
    const byName = mockSessionsPage(p({ q: 'AMARA', limit: '50' }), NOW)!.data;
    expect(byName.length).toBeGreaterThan(0);
    expect(mockSessionsPage(p({ q: 'kwame@example' }), NOW)!.data.length).toBeGreaterThan(0);
    expect(mockSessionsPage(p({ q: MOVED_FROM_ID }), NOW)!.data.map((r) => r.id)).toEqual([
      MOVED_TO_ID,
    ]);
    expect(mockSessionsPage(p({ q: 'c1a5e000-0000-4000-8000-999999999999' }), NOW)!.data).toEqual(
      [],
    );
  });

  it('dates bound the start, both inclusive; one without an offset, or backwards, is a 422', () => {
    const today = mockSessionsPage(
      p({
        date_from: '2026-12-15T00:00:00+01:00',
        date_to: '2026-12-15T23:59:59+01:00',
        limit: '50',
      }),
      NOW,
    )!;
    expect(
      today.data.every(
        (r) =>
          r.starts_at >= '2026-12-14T23:00:00.000Z' && r.starts_at <= '2026-12-15T22:59:59.999Z',
      ),
    ).toBe(true);
    expect(mockSessionsSummary(p({ date_from: '2026-12-15T00:00:00' }), NOW)).toBeNull();
    expect(
      mockSessionsSummary(
        p({ date_from: '2026-12-16T00:00:00Z', date_to: '2026-12-15T00:00:00Z' }),
        NOW,
      ),
    ).toBeNull();
  });

  it('the detail has one moved event for the chain, an old id reads the latest, an unknown id none', () => {
    const d = mockSessionDetail(MOVED_TO_ID, NOW)!;
    expect(d.events.filter((e) => e.kind === 'moved')).toHaveLength(1);
    expect(d.events.some((e) => e.kind === 'cancelled' || e.kind === 'withdrawn')).toBe(false);
    // An older id in the chain reads its latest session.
    expect(mockSessionDetail(MOVED_FROM_ID, NOW)?.id).toBe(MOVED_TO_ID);
    expect(mockSessionDetail('00000000-0000-4000-8000-000000000000', NOW)).toBeNull();
  });

  it('the chain’s story runs oldest first, and the live session has the mentee in the room', () => {
    const d = mockSessionDetail(MOVED_TO_ID, NOW)!;
    expect(d.events.map((e) => e.kind)).toEqual(['requested', 'accepted', 'moved']);
    const live = mockSessionRows(NOW).find(
      (r) => r.status === 'confirmed' && Date.parse(r.starts_at) <= NOW.getTime(),
    )!;
    const l = mockSessionDetail(live.id, NOW)!;
    expect(l.mentee).toMatchObject({ in_room: true, time_in_room_minutes: null });
    expect(l.events.at(-1)).toMatchObject({ kind: 'joined', actor: 'mentee' });
  });
});
