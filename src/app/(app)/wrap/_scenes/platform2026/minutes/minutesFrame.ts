import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { easeInOut } from '../../../_engine/timeline';
import { beats } from '../motion';

/** The minutes scene's length (PlatformWrap.dc.html s3: 5.6 s). */
export const MINUTES_SECONDS = 5.6;

/** Hours and days are the data layer's (hoursOf: whole, rounded down; daysOf: to the nearest half). */
export type MinutesView = { minutes: number; hours: number; days: number };

export const selectMinutes = (w: PlatformWrap): MinutesView => {
  const { minutes, hours, days } = w.figures;
  return { minutes, hours, days };
};

/** Days as the design writes them: a half is the ½ glyph ("4½", "½"). */
export function halves(days: number): string {
  const whole = Math.floor(days);
  const half = days - whole >= 0.5 ? '½' : '';
  return whole === 0 && half ? half : `${whole.toLocaleString('en-GB')}${half}`;
}

/**
 * The scene at `t` (0..1 of 5.6 s): the ring draws round as the minutes
 * count up, then the hours and the days rise in. Reduced motion is the last
 * frame.
 */
export function minutesFrame(t: number, view: Pick<MinutesView, 'minutes'>) {
  const { at, up } = beats(t, MINUTES_SECONDS);
  const ring = easeInOut(at(0.4, 2.4));
  return {
    ring,
    // The design counts on the ring's own easing (round(min·p)), not countUp's.
    count: Math.round(view.minutes * ring),
    hoursOpacity: at(2.6, 3.0),
    hoursY: up(2.6, 3.0),
    daysOpacity: at(3.3, 3.8),
    daysY: up(3.3, 3.8),
  };
}
