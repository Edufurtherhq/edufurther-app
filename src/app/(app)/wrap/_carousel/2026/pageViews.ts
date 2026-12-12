import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_COPY } from '@/lib/copy/wrap';
import { formatCount } from '@/lib/utils/format';
import {
  selectConsistency,
  type ConsistencyView,
} from '../../_scenes/2026/consistency/consistencyFrame';
import { ticketUnit } from '../../_scenes/2026/minutes/minutesFrame';
import { selectReach, type ReachView } from '../../_scenes/2026/reach/reachFrame';
import { selectRhythm, type RhythmView } from '../../_scenes/2026/rhythm/rhythmFrame';

/**
 * What each 2026 carousel page reads from the letter (CarouselV2/V3.dc.html).
 * Wherever a letter scene already works a figure out, the page takes the
 * scene's own selector, so the carousel never tells the year differently.
 */

/** The slot-1 stamp key that earns page 1 its chip (backend, 13 Dec). */
export const FOUNDING_KEY = 'founding_mentor';

export type LetterPageView = {
  /** "Founding mentor · Joined 2024": the slot-1 stamp's own words, founding mentors only. */
  chip: { name: string; sub: string } | null;
};

export function selectLetterPage(l: WrapLetter): LetterPageView {
  const s = l.content.stamps.find((x) => x.slot === 1);
  return { chip: s && s.key === FOUNDING_KEY ? { name: s.name, sub: s.sub } : null };
}

export type MinutesPageView = {
  minutes: number;
  /**
   * The edition's unit (lectures, class periods); null when the minutes fill
   * none. `heading` is the unit as the letter's ticket names it ("lectures"
   * for "university lectures", CarouselV2; "class periods" whole, V3).
   */
  units: { label: string; heading: string; minutes: number; count: number } | null;
};

export function selectMinutesPage(l: WrapLetter): MinutesPageView {
  const c = l.content.comparison;
  return {
    minutes: l.figures.minutes,
    units:
      c.count > 0
        ? {
            label: c.unitLabel,
            heading: ticketUnit(
              WRAP_COPY.sameTimeIn,
              c.unitLabel,
              WRAP_COPY.unitMin(formatCount(l.figures.minutes)),
            ),
            minutes: c.unitMinutes,
            count: c.count,
          }
        : null,
  };
}

/** Reach as the letter draws it; the carousel always says who came back (it has no returning page). */
export const selectReachPage = (l: WrapLetter): ReachView => selectReach(l, false);

/** Consistency as the letter draws it: bars, or the calendar (`rules.month_view`). */
export const selectConsistencyPage = (l: WrapLetter): ConsistencyView => selectConsistency(l);

/** Rhythm as the letter tells it: the favourite day, its share and stamp 3. */
export const selectRhythmPage = (l: WrapLetter): RhythmView => selectRhythm(l);
