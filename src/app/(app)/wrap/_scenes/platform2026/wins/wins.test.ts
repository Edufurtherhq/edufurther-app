import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { resolvePlatformScenes } from '../../index';
import { PLATFORM_2026 } from '../registry';
import { selectWins, stampLook, winsFrame } from './winsFrame';

describe('wins scene', () => {
  it('reads the team’s count and caption, and the year for the stamps', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    w.content.wins = 8;
    w.content.winsLine = ' Eight futures, officially unlocked. ';
    expect(selectWins(w)).toEqual({
      wins: 8,
      line: 'Eight futures, officially unlocked.',
      year: 2026,
    });
    w.content.winsLine = null;
    expect(selectWins(w).line).toBeNull();
  });

  it('skips the scene with no count from the team, or a count of none', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    const keys = () => resolvePlatformScenes(PLATFORM_2026, w).map((s) => s.key);
    expect(keys()).toContain('wins');
    w.content.wins = null;
    expect(keys()).not.toContain('wins');
    w.content.wins = 0;
    expect(keys()).not.toContain('wins');
  });

  it('gives the stamps the design’s faces, glyphs and tilts in turn', () => {
    expect([0, 1, 2, 3, 4].map((i) => stampLook(i))).toEqual([
      { face: 'gold', icon: 'school', tilt: -4 },
      { face: 'mint', icon: 'workspace_premium', tilt: -3 },
      { face: 'white', icon: 'school', tilt: -2 },
      { face: 'mintPale', icon: 'workspace_premium', tilt: -1 },
      { face: 'gold', icon: 'school', tilt: 0 },
    ]);
  });

  it('starts empty: the count small, no line, every stamp still above the sheet', () => {
    const f = winsFrame(0, 8);
    expect(f).toMatchObject({ countScale: 0.6, unitOpacity: 0, captionOpacity: 0 });
    expect(f.stamps.every((s) => s.opacity === 0 && s.y === -240)).toBe(true);
  });

  it('ends with everything in place (the reduced-motion frame)', () => {
    const f = winsFrame(1, 8);
    expect(f).toMatchObject({ countScale: 1, unitOpacity: 1, captionOpacity: 1 });
    expect(f.stamps).toHaveLength(8);
    f.stamps.forEach((s, i) => {
      expect(s).toMatchObject({ opacity: 1, scale: 1, rotate: stampLook(i).tilt });
      expect(s.y).toBeCloseTo(0);
    });
  });
});
