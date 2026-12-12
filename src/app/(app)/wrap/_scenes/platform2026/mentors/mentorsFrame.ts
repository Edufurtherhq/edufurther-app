import { mapPins, type PlatformWrap } from '@/lib/api/data/platformWrap';
import { clamp01 } from '../../../_engine/timeline';
import { countUp } from '../../2026/frame';
import { beats, pop } from '../motion';
import { placePins, type PlacedPin } from './globe';

/** The mentors scene's length (PlatformWrap.dc.html s2m: 7.6 s). */
export const MENTORS_SECONDS = 7.6;

export type MentorsView = {
  mentors: number;
  /** Every mentor country, most mentors first (screen readers hear them all). */
  countries: string[];
  pins: PlacedPin[];
  /** Countries with no pin on the globe: the "+N more" pill. */
  more: number;
};

export const selectMentors = (w: PlatformWrap): MentorsView => {
  const all = mapPins(w.mentors);
  const { placed, unplaced } = placePins(all);
  return {
    mentors: w.figures.mentors,
    countries: all.map((p) => p.name),
    pins: placed,
    more: unplaced,
  };
};

/** One pin (and the "+N more" pill, last) at a moment. */
export type PinFrame = { opacity: number; scale: number };

/**
 * The scene at `t` (0..1 of 7.6 s): the count (phase A) lifts away at 2.6 s
 * for the heading and the globe (phase B), whose pins pop on one by one. The
 * meridians turn all scene long; they are drawn at full width and squeezed
 * (scaleX), so the turn is a transform. Reduced motion is the last frame.
 * `pills`: the pins plus the "+N more" pill, if any.
 */
export function mentorsFrame(t: number, mentors: number, pills: number) {
  const { sec, at, up } = beats(t, MENTORS_SECONDS);
  const turn = sec * 0.6;
  const pins: PinFrame[] = Array.from({ length: pills }, (_, i) => {
    const p = at(3.7 + i * 0.3, 4.1 + i * 0.3);
    return { opacity: clamp01(p * 2), scale: 0.5 + 0.5 * pop(p) };
  });
  return {
    countOpacity: at(0, 0.2) * (1 - at(2.6, 3.0)),
    countY: -at(2.6, 3.0) * 40,
    count: countUp(mentors, at(0.4, 1.3)),
    headOpacity: at(3.0, 3.5),
    headY: up(3.0, 3.5),
    globeOpacity: at(3.1, 3.8),
    /** Six meridians' widths, 0..1 of the globe's. */
    meridians: Array.from({ length: 6 }, (_, i) => Math.abs(Math.cos(turn + (i * Math.PI) / 6))),
    pins,
    captionOpacity: at(6.2, 6.7),
  };
}
