import { toWrapLetter } from '@/lib/api/data/wraps';
import { goodnessLetter, muhammadLetter } from '@/lib/api/mock/wraps';
import { KEY_SCALE, recapFrame } from './recapFrame';
import { recapView } from './recapView';

describe('recapFrame', () => {
  it('starts zoomed in on the mosaic, the poster not yet there', () => {
    const f = recapFrame(0, [1, 6, 2, 4]);
    expect(f.tiles[0]?.scale).toBeCloseTo(3.6);
    expect(f.posterOpacity).toBe(0);
    expect(f.headOpacity).toBe(0);
    expect(f.confetti).toEqual([]);
  });

  it('mid-way the grid sits at its 3×3 places, and the gold bursts', () => {
    const f = recapFrame(0.45, [1, 6, 2, 4]);
    expect(f.tiles[0]).toMatchObject({ x: 24, y: 150, scale: 1, opacity: 1 });
    expect(f.tiles[8]).toMatchObject({ x: 258, y: 408 });
    expect(f.confetti.length).toBeGreaterThan(0);
  });

  it('ends with four tiles on the poster and the rest gone', () => {
    const f = recapFrame(1, [1, 6, 2, 4]);
    expect(f.tiles[1]).toMatchObject({ x: 42, y: 213, scale: KEY_SCALE, opacity: 1, z: 5 });
    expect(f.tiles[6]).toMatchObject({ x: 201, y: 213 });
    expect(f.tiles[2]).toMatchObject({ x: 42, y: 388 });
    expect(f.tiles[4]).toMatchObject({ x: 201, y: 388 });
    for (const i of [0, 3, 5, 7, 8]) expect(f.tiles[i]?.opacity).toBe(0);
    expect(f.posterOpacity).toBe(1);
    expect(f.posterScale).toBe(1);
    expect(f.captionOpacity).toBe(1);
    expect(f.headOpacity).toBe(0);
    expect(f.confetti).toEqual([]);
  });
});

describe('recapView', () => {
  it('Goodness (V2): the design tiles from her figures; the share stays on the poster', () => {
    const v = recapView(toWrapLetter(goodnessLetter()));
    expect(v.memberSince).toBe('Sept 2024');
    expect(v.tiles.map((t) => t.stat)).toEqual([
      '2024',
      '2,160',
      '21',
      '11',
      'The Anchor',
      'Wed',
      '33.6%',
      '42%',
      '5.0',
    ]);
    expect(v.tiles[5]?.label).toBe('busiest day · 33%');
    expect(v.keys).toEqual([1, 6, 2, 4]);
  });

  it('a lighter year (V3): busiest month, stamps earned, and the day stays instead', () => {
    const v = recapView(toWrapLetter(muhammadLetter()));
    expect(v.tiles[3]?.icon).toBe('trending_up');
    expect(v.tiles[6]?.label).toBe('stamps earned');
    expect(v.keys).toEqual([1, 5, 2, 4]);
  });
});
