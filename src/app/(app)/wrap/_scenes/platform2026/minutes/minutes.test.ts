import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { halves, minutesFrame, selectMinutes } from './minutesFrame';

const withMinutes = (minutes: number) => {
  const wire = platformWrapFixture();
  wire.figures.minutes = minutes;
  return toPlatformWrap(wire, 'public');
};

describe('minutes scene', () => {
  it('takes hours rounded down and days to the nearest half (the design: 6,435)', () => {
    expect(selectMinutes(withMinutes(6435))).toEqual({ minutes: 6435, hours: 107, days: 4.5 });
    // 119 minutes is still one hour, never "2".
    expect(selectMinutes(withMinutes(119)).hours).toBe(1);
    // 1.24 days rounds down to 1, 1.25 up to 1½.
    expect(selectMinutes(withMinutes(1440 * 1.24)).days).toBe(1);
    expect(selectMinutes(withMinutes(1440 * 1.25)).days).toBe(1.5);
  });

  it('writes a half day as the ½ glyph', () => {
    expect(halves(4.5)).toBe('4½');
    expect(halves(0.5)).toBe('½');
    expect(halves(130)).toBe('130');
    expect(halves(1200.5)).toBe('1,200½');
  });

  it('starts empty: no count, no ring, no lines', () => {
    expect(minutesFrame(0, { minutes: 6435 })).toMatchObject({
      ring: 0,
      count: 0,
      hoursOpacity: 0,
      hoursY: 20,
      daysOpacity: 0,
    });
  });

  it('counts on the ring: half way round, half the minutes', () => {
    // 1.4 s is the middle of the ring's 0.4–2.4 s sweep.
    const f = minutesFrame(1.4 / 5.6, { minutes: 6435 });
    expect(f.ring).toBeCloseTo(0.5);
    expect(f.count).toBe(Math.round(6435 * f.ring));
  });

  it('ends with everything in place (the reduced-motion frame)', () => {
    expect(minutesFrame(1, { minutes: 6435 })).toEqual({
      ring: 1,
      count: 6435,
      hoursOpacity: 1,
      hoursY: 0,
      daysOpacity: 1,
      daysY: 0,
    });
  });
});
