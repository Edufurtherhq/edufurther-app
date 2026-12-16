import { goodness, muhammad } from '../sceneTestKit';
import {
  clearedFraction,
  clearedIn,
  oneIn,
  pie,
  selectShare,
  shareFrame,
  shouldReveal,
  underZoom,
} from './shareFrame';

describe('share scene maths', () => {
  it('selects the share and the year; null when the mentor has none', () => {
    expect(selectShare(goodness())).toEqual({ sharePct: 33.6, year: 2026 });
    expect(selectShare(muhammad()).sharePct).toBeNull();
  });

  it('reads a share as one minute in N', () => {
    expect(oneIn(33.6)).toBe(3);
    expect(oneIn(12.5)).toBe(8);
    expect(oneIn(90)).toBe(1);
  });

  it('counts the cleared pixels and grows the number under the card', () => {
    const alpha = new Uint8Array(64 * 4).fill(255);
    for (let i = 3; i < alpha.length / 2; i += 64) alpha[i] = 0;
    expect(clearedFraction(alpha)).toBe(0.5);
    expect(underZoom(0)).toBe(0.84);
    expect(underZoom(1)).toBe(1);
  });

  it('reveals when the finger lifts past the threshold, mid-stroke only when nearly all is gone', () => {
    expect(shouldReveal(0.6, true)).toBe(false);
    expect(shouldReveal(0.96, true)).toBe(true);
    expect(shouldReveal(0.43, false)).toBe(true);
    expect(shouldReveal(0.3, false)).toBe(false);
  });

  it('reveals as soon as "1 in X" is uncovered, finger down or not (owner, 15 Dec)', () => {
    expect(shouldReveal(0.3, true, 0.7)).toBe(true);
    expect(shouldReveal(0.3, true, 0.5)).toBe(false);
    expect(shouldReveal(0.2, false, 0.75)).toBe(true);
  });

  it('measures one box of the card: only the pixels inside it count', () => {
    // 8×2 RGBA, the left half cleared.
    const alpha = Array.from({ length: 8 * 2 * 4 }, (_, i) =>
      i % 4 === 3 ? ((i >> 2) % 8 < 4 ? 0 : 255) : 0,
    );
    expect(clearedIn(alpha, 8, { x: 0, y: 0, w: 4, h: 2 }, 1)).toBe(1);
    expect(clearedIn(alpha, 8, { x: 4, y: 0, w: 4, h: 2 }, 1)).toBe(0);
    expect(clearedIn(alpha, 8, { x: 2, y: 0, w: 4, h: 2 }, 1)).toBe(0.5);
    expect(clearedIn(alpha, 8, { x: -5, y: -5, w: 2, h: 2 }, 1)).toBe(0);
  });

  it('draws the wedge as large as the share, past half with the long arc', () => {
    expect(pie(33.6, 0).wedge).toContain(' 0 0 1 ');
    expect(pie(60, 0).wedge).toContain(' 0 1 1 ');
  });

  it('ends on the full share, the pie and the copy shown', () => {
    const end = shareFrame(1, 33.6);
    expect(end.shown).toBe(33.6);
    expect(end).toMatchObject({ zoom: 1, pieOpacity: 1, youOpacity: 1, copyOpacity: 1 });
    expect(shareFrame(0, 33.6).shown).toBe(0);
  });
});
