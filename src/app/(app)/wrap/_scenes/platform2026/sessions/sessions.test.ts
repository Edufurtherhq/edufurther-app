import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { GRID_MAX, gridCells, reducedTime, selectSessions, sessionsFrame } from './sessionsFrame';

/** The design's year: 370 booked in 2026, 60 before (2024–25), 86%, 45 minutes. */
function designWrap() {
  const wire = platformWrapFixture();
  wire.figures.sessions = 301; // held: never shown
  wire.figures.sessions_booked = 370;
  wire.figures.share_of_all_time_pct = 86;
  wire.figures.avg_session_minutes = 45;
  wire.figures.booked_by_year = [
    { year: 2024, sessions: 10, sessions_booked: 22 },
    { year: 2025, sessions: 30, sessions_booked: 38 },
    { year: 2026, sessions: 301, sessions_booked: 370 },
  ];
  return toPlatformWrap(wire, 'public');
}

describe('sessions scene', () => {
  it('shows booked sessions only, as drawn: the held count is never used', () => {
    const v = selectSessions(designWrap());
    expect(v).toEqual({
      year: 2026,
      booked: 370,
      earlier: 60,
      earlierLabel: '2024–25',
      sharePct: 86,
      avgMinutes: 45,
      cells: { earlier: 60, year: 370 },
    });
    const held = designWrap();
    held.figures.sessions = 9_999;
    held.figures.bookedByYear = held.figures.bookedByYear.map((y) => ({ ...y, sessions: 9_999 }));
    expect(selectSessions(held)).toEqual(v);
  });

  it('names the earlier years that booked any, and none without them', () => {
    const w = designWrap();
    w.figures.bookedByYear[0]!.sessionsBooked = 0;
    expect(selectSessions(w).earlierLabel).toBe('2025');
    w.figures.bookedByYear = w.figures.bookedByYear.slice(2);
    expect(selectSessions(w)).toMatchObject({ earlier: 0, earlierLabel: null });
  });

  it('draws one cell per session up to 430, then shares the 430 out', () => {
    expect(gridCells(60, 370)).toEqual({ earlier: 60, year: 370 });
    expect(gridCells(0, 12)).toEqual({ earlier: 0, year: 12 });
    // The mock: 2,905 before, 5,218 this year.
    const big = gridCells(2_905, 5_218);
    expect(big.earlier + big.year).toBe(GRID_MAX);
    expect(big.earlier).toBe(Math.round((2_905 / 8_123) * GRID_MAX));
    // Each side with any keeps at least one cell.
    expect(gridCells(1, 100_000)).toEqual({ earlier: 1, year: GRID_MAX - 1 });
    expect(gridCells(100_000, 1)).toEqual({ earlier: GRID_MAX - 1, year: 1 });
  });

  it('starts empty: no count, no cells, nothing of the clock', () => {
    const f = sessionsFrame(0, { booked: 370, avgMinutes: 45, cells: { earlier: 60, year: 370 } });
    expect(f).toMatchObject({
      count: 0,
      aOpacity: 1,
      shareOpacity: 0,
      bOpacity: 0,
      turn: 0,
      avg: 0,
    });
    expect(f.cells.every((o) => o === 0)).toBe(true);
  });

  it('fills the grid and the share line in phase A', () => {
    const f = sessionsFrame(4 / 10.2, {
      booked: 370,
      avgMinutes: 45,
      cells: { earlier: 60, year: 370 },
    });
    expect(f).toMatchObject({ count: 370, aOpacity: 1, shareOpacity: 1, bOpacity: 0 });
    expect(f.cells).toHaveLength(430);
    expect(f.cells.every((o) => o === 1)).toBe(true);
  });

  it('ends on the clock at the average: 45 minutes is three quarters round', () => {
    const f = sessionsFrame(1, { booked: 370, avgMinutes: 45, cells: { earlier: 60, year: 370 } });
    expect(f).toMatchObject({ aOpacity: 0, shareOpacity: 0, bOpacity: 1, bY: 0, avg: 45 });
    expect(f.turn).toBeCloseTo(0.75);
    expect(f.clockScale).toBeCloseTo(1);
    expect(f).toMatchObject({ avgLineOpacity: 1, captionOpacity: 1, captionY: 0 });
  });

  it('reduced motion: phase A at rest for the first half of the reading time, then phase B', () => {
    const v = { booked: 370, avgMinutes: 45, cells: { earlier: 60, year: 370 } };
    const a = sessionsFrame(reducedTime(0), v);
    expect(a).toMatchObject({
      count: 370,
      aOpacity: 1,

      shareOpacity: 1,
      shareY: 0,
      bOpacity: 0,
    });
    expect(a.aY).toBeCloseTo(0);
    expect(a.cells.every((o) => o === 1)).toBe(true);
    expect(sessionsFrame(reducedTime(0.49), v)).toEqual(a);
    const b = sessionsFrame(reducedTime(0.5), v);
    expect(b).toMatchObject({
      aOpacity: 0,
      bOpacity: 1,
      avg: 45,
      avgLineOpacity: 1,
      captionOpacity: 1,
    });
  });

  it('fills the face for an average over an hour; the count stays exact', () => {
    const f = sessionsFrame(1, { booked: 5, avgMinutes: 75, cells: { earlier: 0, year: 5 } });
    expect(f.turn).toBe(1);
    expect(f.avg).toBe(75);
  });
});
