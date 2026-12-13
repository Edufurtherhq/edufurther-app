import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { resolvePlatformScenes } from '../../index';
import { PLATFORM_2026 } from '../registry';
import { MONTH_DOT, dayShares, rhythmFrame, selectRhythm } from './rhythmFrame';

describe('rhythm scene', () => {
  it('reads the weekdays, the favourite day and the busiest month', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    expect(selectRhythm(w)).toEqual({
      weekdays: [712, 688, 655, 640, 571, 612, 534],
      favouriteDay: 1,
      busiestMonth: 11,
    });
  });

  it('skips the scene in a year with no sessions', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    const keys = () => resolvePlatformScenes(PLATFORM_2026, w).map((s) => s.key);
    expect(keys()).toContain('rhythm');
    w.figures.favouriteDay = null;
    expect(keys()).not.toContain('rhythm');
    w.figures.favouriteDay = 6;
    w.figures.busiestMonth = null;
    expect(keys()).not.toContain('rhythm');
  });

  it('draws each day against the busiest day, as drawn', () => {
    // The design's week: Saturday the tallest.
    expect(dayShares([42, 38, 50, 44, 36, 100, 60])).toEqual([0.42, 0.38, 0.5, 0.44, 0.36, 1, 0.6]);
    expect(dayShares([0, 0, 0, 0, 0, 0, 0])).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('starts empty: no lines, no bars, the busiest month a plain dot', () => {
    const f = rhythmFrame(0, 7);
    expect(f).toMatchObject({
      dayOpacity: 0,
      dayY: 20,
      monthOpacity: 0,
      dayGlow: false,
      monthLit: false,
      monthGlow: false,
    });
    expect(f.monthScale).toBeCloseTo(10 / MONTH_DOT);
    expect(f.bars.every((b) => b === 0)).toBe(true);
  });

  it('ends with everything in place (the reduced-motion frame)', () => {
    const f = rhythmFrame(1, 7);
    expect(f).toMatchObject({
      dayOpacity: 1,
      dayY: 0,
      monthOpacity: 1,
      monthY: 0,
      dayGlow: true,
      monthLit: true,
      monthScale: 1,
      monthGlow: true,
    });
    expect(f.bars).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });
});
