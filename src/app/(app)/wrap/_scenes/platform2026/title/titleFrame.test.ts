import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { selectTitle, titleFrame } from './titleFrame';

describe('title scene', () => {
  it('splits the year as drawn', () => {
    expect(selectTitle(toPlatformWrap(platformWrapFixture(), 'public'))).toEqual({
      year: 2026,
      head: '20',
      tail: '26',
    });
  });

  it('starts off-canvas and hidden', () => {
    const f = titleFrame(0);
    expect(f).toMatchObject({ kickerOpacity: 0, wrappedOpacity: 0, subOpacity: 0 });
    expect(f.headX).toBe(-560);
    expect(f.tailX).toBe(560);
    expect(f.stripeX).toBe(-700);
    expect(f.wrappedY).toBe(30);
  });

  it('keeps the design’s beats in seconds of the 4.8 s scene', () => {
    // 0.6 s: the kicker is in; 1.1 s: "20" has landed, "26" not yet.
    expect(titleFrame(0.6 / 4.8).kickerOpacity).toBe(1);
    expect(titleFrame(1.1 / 4.8).headX).toBeCloseTo(0);
    expect(titleFrame(1.1 / 4.8).tailX).toBeGreaterThan(0);
  });

  it('ends with everything in place (the reduced-motion frame)', () => {
    expect(titleFrame(1)).toEqual({
      kickerOpacity: 1,
      headX: -0,
      tailX: 0,
      wrappedOpacity: 1,
      wrappedY: 0,
      subOpacity: 1,
      stripeX: -0,
    });
  });
});
