import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { resolvePlatformScenes } from '../../index';
import { PLATFORM_2026 } from '../registry';
import { quoteFit, reducedQuote, selectVoices, voicesFrame } from './voicesFrame';

describe('voices scene', () => {
  it('reads the rating and up to three quotes’ words, and never a name', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'member');
    const v = selectVoices(w);
    expect(v.rating).toEqual({ value: 4.9, count: 1186 });
    expect(v.quotes).toHaveLength(3);
    expect(JSON.stringify(v)).not.toMatch(/Chiamaka|Halima|Tobi/);
  });

  it('drops a rating with no reviews and blank quotes', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    w.figures.rating = { value: 0, count: 0 };
    w.content.quotes[1]!.text = '  ';
    const v = selectVoices(w);
    expect(v.rating).toBeNull();
    expect(v.quotes).toHaveLength(2);
  });

  it('skips the scene with no rating and no quote', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    const keys = () => resolvePlatformScenes(PLATFORM_2026, w).map((s) => s.key);
    w.figures.rating = null;
    expect(keys()).toContain('voices');
    w.content.quotes = [];
    expect(keys()).not.toContain('voices');
  });

  it('keeps a quote up to the design’s longest at 40px, and shrinks a longer one to 0.7 at most', () => {
    expect(quoteFit('x'.repeat(120))).toBe(1);
    expect(quoteFit('x'.repeat(240))).toBeCloseTo(0.707, 3);
    expect(quoteFit('x'.repeat(1000))).toBe(0.7);
  });

  it('brings the quotes in one after another; the last one stays', () => {
    const at = (s: number) => voicesFrame(s / 8.4, 3);
    expect(at(0).rating).toBe(0);
    expect(at(0).quotes.every((q) => q.opacity === 0)).toBe(true);
    expect(at(3).quotes.map((q) => q.active)).toEqual([true, false, false]);
    expect(at(3).quotes[0]!.opacity).toBe(1);
    expect(at(5).quotes.map((q) => q.opacity)).toEqual([0, 1, 0]);
    const end = voicesFrame(1, 3);
    expect(end.rating).toBe(1);
    expect(end.quotes.map((q) => q.opacity)).toEqual([0, 0, 1]);
    expect(end.quotes[2]!.y).toBeCloseTo(0);
  });

  it('one quote stays from when it comes in', () => {
    const end = voicesFrame(1, 1);
    expect(end.quotes).toEqual([{ opacity: 1, y: 0, active: true }]);
  });

  it('reduced motion: every quote in turn, still, through the reading time', () => {
    expect([0, 0.34, 0.67, 1].map((d) => reducedQuote(d, 3))).toEqual([0, 1, 2, 2]);
    expect(reducedQuote(0.9, 0)).toBe(0);
    const f = voicesFrame(0, 3, 1);
    expect(f.rating).toBe(1);
    expect(f.quotes).toEqual([
      { opacity: 0, y: -24, active: false },
      { opacity: 1, y: 0, active: true },
      { opacity: 0, y: 24, active: false },
    ]);
  });
});
