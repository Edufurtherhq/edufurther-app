import type { WrapLetter } from '@/lib/api/data/wraps';
import { light, muhammad } from '../sceneTestKit';
import { momentumFrame, selectMomentum } from './momentumFrame';

const withMonths = (l: WrapLetter, months: number[], busiestMonth: number): WrapLetter => ({
  ...l,
  figures: { ...l.figures, months, busiestMonth },
});

describe('selectMomentum', () => {
  it('a steady year names and stars no month (every active month equal)', () => {
    const v = selectMomentum(withMonths(light(), [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0], 3));
    expect(v.steady).toEqual({ each: 1, months: 3, all: true });
    expect(v.nodes.some((n) => n.busiest)).toBe(false);
    expect(v.arrow).toBeNull();
  });

  it('a tie peaks on the latest tied month', () => {
    const v = selectMomentum(withMonths(light(), [0, 0, 0, 0, 2, 1, 0, 0, 0, 0, 2, 0], 5));
    expect(v.steady).toBeNull();
    expect(v.busiestMonth).toBe(11);
    expect(v.nodes.filter((n) => n.busiest).map((n) => n.month)).toEqual([11]);
  });

  it('a late peak (Muhammad, November): the design drawn, one node per month mentored in', () => {
    const v = selectMomentum(muhammad());
    expect(v.nodes.map((n) => [n.month, n.count, n.busiest, n.x])).toEqual([
      [5, 1, false, 30],
      [9, 1, false, 128],
      [10, 1, false, 222],
      [11, 2, true, 296],
    ]);
    expect(v).toMatchObject({
      busiestMonth: 11,
      busiestCount: 2,
      late: true,
      finishedStronger: true,
    });
    // The peak node is the design's: 58 across, at the plot's top, last on the line.
    expect(v.nodes[3]).toMatchObject({ y: 40, d: 58, at: 1 });
    expect(v.nodes.every((n) => n.labelled)).toBe(true);
    expect(v.arrow).toEqual({ dx: 0 });
    expect(v.stamp).toMatchObject({ slot: 2, name: 'Momentum Maker' });
  });

  it('an early peak (Tolu, May): the peak first, the line on to November, no arrow', () => {
    const v = selectMomentum(light());
    expect(v.busiestMonth).toBe(5);
    expect(v.nodes.map((n) => [n.month, n.x])).toEqual([
      [5, 30],
      [6, 163],
      [11, 296],
    ]);
    expect(v.nodes[0]).toMatchObject({ busiest: true, y: 40, d: 58 });
    expect(v.path.endsWith('296.0,103.0')).toBe(true);
    expect(v.arrow).toBeNull();
    expect(v.late).toBe(false);
    expect(v.finishedStronger).toBe(false);
  });

  it('one month mentored in: a single node, the peak, at the design’s peak place', () => {
    const v = selectMomentum(withMonths(muhammad(), [0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    expect(v.nodes).toHaveLength(1);
    expect(v.nodes[0]).toMatchObject({ month: 3, busiest: true, labelled: true, x: 296, d: 58 });
    expect(v.arrow).toEqual({ dx: 0 });
    expect(v.late).toBe(false);
  });

  it('two active months, equal: steady, both at the top, no month crowned', () => {
    const v = selectMomentum(withMonths(muhammad(), [0, 2, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0], 9));
    expect(v.steady).toEqual({ each: 2, months: 2, all: true });
    expect(v.nodes.map((n) => n.busiest)).toEqual([false, false]);
    expect(v.nodes[0]!.y).toBe(40);
    expect(v.late).toBe(true);
    // Halves level: no "finished stronger".
    expect(v.finishedStronger).toBe(false);
  });

  it('a crowded year: nodes shrink so none touch, and the busiest keeps its label', () => {
    // Ten months, the most a light year (10 sessions or fewer) can have.
    const months = [1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 0, 0];
    const v = selectMomentum(withMonths(muhammad(), months, 3));
    expect(v.nodes).toHaveLength(10);
    for (let i = 1; i < v.nodes.length; i++) {
      const [a, b] = [v.nodes[i - 1]!, v.nodes[i]!];
      expect(b.x - a.x).toBeGreaterThanOrEqual((a.d + b.d) / 2);
    }
    expect(v.nodes[2]).toMatchObject({ busiest: true, labelled: true });
    expect(v.nodes.filter((n) => n.labelled).length).toBeLessThan(10);
  });

  it('claims a late surge only for September to December', () => {
    const at = (b: number) => {
      const months = Array.from({ length: 12 }, (_, i) => (i + 1 === b ? 2 : 0));
      return selectMomentum(withMonths(muhammad(), months, b)).late;
    };
    expect([1, 8, 9, 12].map(at)).toEqual([false, false, true, true]);
  });
});

describe('momentumFrame', () => {
  const view = selectMomentum(muhammad());

  it('draws the line in, then the busiest gold and glowing', () => {
    expect(momentumFrame(0, view).path).toBe(1);
    const end = momentumFrame(1, view);
    expect(end.path).toBe(0);
    expect(end.nodes).toHaveLength(4);
    expect(end.nodes[3]).toMatchObject({ starOpacity: 1, pulse: true });
    expect(end.nodes[0]).toMatchObject({ starOpacity: 0, pulse: false });
    expect(end.nodes.every((n) => n.scale === 1)).toBe(true);
    expect(end.chartY).toBe(16);
  });

  it('pops each node in as the line reaches it', () => {
    const mid = momentumFrame(0.3, view);
    expect(mid.nodes[0]!.scale).toBeGreaterThan(0);
    expect(mid.nodes[3]!.scale).toBe(0);
  });
});
