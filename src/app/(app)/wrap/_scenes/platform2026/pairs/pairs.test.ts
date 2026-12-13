import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { network } from './network';
import { pairsFrame, selectPairs } from './pairsFrame';

const near = (a: { x: number; y: number }, x: number, y: number) => {
  expect(a.x).toBeCloseTo(x, 0);
  expect(a.y).toBeCloseTo(y, 0);
};
/** Where a line ends: its start, `len` along `angle`. */
const end = (l: { x: number; y: number; len: number; angle: number }) => ({
  x: l.x + l.len * Math.cos((l.angle * Math.PI) / 180),
  y: l.y + l.len * Math.sin((l.angle * Math.PI) / 180),
});

describe('pairs network', () => {
  it('reproduces the design’s drawing for 17 mentors, 100 mentees, 113 pairs', () => {
    const n = network(17, 100, 113);
    expect(n.mentors).toHaveLength(17);
    expect(n.mentees).toHaveLength(100);
    expect(n.lines).toHaveLength(113);
    // PlatformWrap.dc.html DATA, a sample of each list.
    near(n.mentors[0]!, 270, 493);
    near(n.mentors[1]!, 303.2, 499.2);
    near(n.mentors[9]!, 253.1, 675.4);
    near(n.mentees[0]!, 270, 387);
    near(n.mentees[1]!, 288.7, 359.8);
    near(n.mentees[50]!, 270, 783);
    // Mentee 3 joins mentor 1 (nearest); the first extra joins it to mentor 0.
    near(n.lines[3]!, 303.2, 499.2);
    near(end(n.lines[3]!), 316.8, 363.9);
    near(n.lines[100]!, 270, 493);
    near(end(n.lines[100]!), 316.8, 363.9);
    // The last extra: mentor 14 to mentee 87.
    near(n.lines[112]!, 187.6, 544);
    near(end(n.lines[112]!), 108.4, 427);
  });

  it('draws no more than the design’s density, and keeps the ratio of extra pairs', () => {
    const n = network(146, 2184, 2630);
    expect(n.mentors).toHaveLength(17);
    expect(n.mentees).toHaveLength(100);
    // 446 extra pairs for 2,184 mentees: 20 per 100.
    expect(n.lines).toHaveLength(120);
  });

  it('draws a small year one dot per person', () => {
    const n = network(3, 8, 10);
    expect(n.mentors).toHaveLength(3);
    expect(n.mentees).toHaveLength(8);
    expect(n.lines).toHaveLength(8 + 2);
  });

  it('draws one line per pair when there are fewer pairs than mentees, spread round the ring', () => {
    const n = network(17, 100, 40);
    expect(n.mentees).toHaveLength(100);
    expect(n.lines).toHaveLength(40);
    // Every line ends at a different mentee dot.
    const ends = n.lines.map((l) => {
      const p = end(l);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    });
    expect(new Set(ends).size).toBe(40);
  });

  it('draws no lines with no pairs', () => {
    const n = network(17, 100, 0);
    expect(n.mentors).toHaveLength(17);
    expect(n.mentees).toHaveLength(100);
    expect(n.lines).toEqual([]);
  });

  it('has no lines without mentors, and no extras with one mentor', () => {
    expect(network(0, 10, 10).lines).toEqual([]);
    expect(network(1, 5, 9).lines).toHaveLength(5);
    expect(network(4, 0, 0)).toMatchObject({ mentees: [], lines: [] });
  });
});

describe('pairs scene', () => {
  const view = selectPairs(toPlatformWrap(platformWrapFixture(), 'public'));

  it('selects the three counts and their network', () => {
    expect(view).toMatchObject({ mentors: 146, mentees: 2184, pairs: 2630 });
    expect(view.net.lines).toHaveLength(120);
  });

  it('starts empty and lands every mark (the reduced-motion frame)', () => {
    const a = pairsFrame(0, view);
    expect(a).toMatchObject({ headOpacity: 0, count: 0, netOpacity: 0, hubOpacity: 0 });
    expect(a.lines.every((l) => l.scale === 0)).toBe(true);
    const z = pairsFrame(1, view);
    expect(z).toMatchObject({ headOpacity: 1, count: 2630, captionOpacity: 1 });
    expect(z.lines.every((l) => l.scale === 1)).toBe(true);
    expect(z.mentees.every((m) => m.opacity === 1 && m.scale === 1)).toBe(true);
    expect(z.mentors.every((m) => m.opacity === 1 && Math.abs(m.scale - 1) < 1e-9)).toBe(true);
  });

  it('keeps the design’s beats in seconds of the 5.6 s scene', () => {
    // 2.2 s: the count has landed; 4.3 s: the caption starts.
    expect(pairsFrame(2.2 / 5.6, view).count).toBe(2630);
    expect(pairsFrame(4.3 / 5.6, view).captionOpacity).toBe(0);
    expect(pairsFrame(4.8 / 5.6, view).captionOpacity).toBe(1);
  });
});
