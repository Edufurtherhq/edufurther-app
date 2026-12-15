import {
  toPublicQuote,
  type PublicWrapQuote,
  type WrapLetter,
  type WrapTopic,
  type WrapTopTopic,
} from '@/lib/api/data/wraps';
import { archetypeLine } from '@/lib/copy/wrapCarousel';
import { WRAP_COPY } from '@/lib/copy/wrap';
import { formatCount } from '@/lib/utils/format';
import {
  calendarMonths,
  selectConsistency,
  type CalendarMonth,
  type ConsistencyView,
} from '../../_scenes/2026/consistency/consistencyFrame';
import { selectMinutes, ticketUnit } from '../../_scenes/2026/minutes/minutesFrame';
import { stampKey } from '../../_parts/stampStyle';
import { selectArchetype, type ArchetypeView } from '../../_scenes/2026/archetype/archetypeFrame';
import { oneIn } from '../../_scenes/2026/share/shareFrame';
import { selectTopics } from '../../_scenes/2026/topics/topicsFrame';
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
   * The letter's ticket unit (lectures, class periods, by the mentor's year);
   * null when the minutes fill none. `heading` is the unit as the letter's
   * ticket names it ("lectures" for "university lectures", CarouselV2;
   * "class periods" whole, V3). `cards`: numbered cards, else blocks.
   */
  units: {
    label: string;
    heading: string;
    minutes: number;
    count: number;
    cards: boolean;
  } | null;
};

/** The minutes scene's own ticket (selectMinutes), so the page and the letter never differ. */
export function selectMinutesPage(l: WrapLetter): MinutesPageView {
  const t = selectMinutes(l).ticket;
  return {
    minutes: l.figures.minutes,
    units:
      t && t.count > 0
        ? {
            label: t.unitLabel,
            heading: ticketUnit(
              WRAP_COPY.sameTimeIn,
              t.headUnit,
              WRAP_COPY.unitMin(formatCount(l.figures.minutes)),
            ),
            minutes: t.unitMinutes,
            count: t.count,
            cards: t.cards,
          }
        : null,
  };
}

/**
 * Reach as the letter draws it (the tier picks cards or the grid), but the
 * grid always says who came back: the letter's from-three rule is its own.
 */
export const selectReachPage = (l: WrapLetter): ReachView => {
  const v = selectReach(l);
  return v.layout === 'dots' ? { ...v, returning: l.figures.returning } : v;
};

/** Consistency as the letter draws it, or the calendar (`rules.month_view`; null: bars). */
export type ConsistencyPageView = ConsistencyView & { calendar: CalendarMonth[] | null };

export const selectConsistencyPage = (l: WrapLetter): ConsistencyPageView => ({
  ...selectConsistency(l),
  calendar:
    l.rules?.monthView === 'calendar'
      ? calendarMonths(l.edition.year, l.figures.months, l.figures.sessionDates)
      : null,
});

/** Rhythm as the letter tells it: the favourite day, its share and stamp 3. */
export const selectRhythmPage = (l: WrapLetter): RhythmView => selectRhythm(l);

export type SharePageView = {
  /** The mentor's share of all mentoring minutes, to a tenth. */
  pct: number;
  /** "1 in every N minutes", as the letter says it. */
  oneIn: number;
  /** v1's "Top 6% of mentors"; null in v2 (no comparing mentors). */
  topPct: number | null;
};

/** Null: no share this year (v2 sends it for active mentors only); the page is skipped. */
export function selectSharePage(l: WrapLetter): SharePageView | null {
  const pct = l.figures.sharePct;
  if (pct === null || pct <= 0) return null;
  return { pct, oneIn: oneIn(pct), topPct: l.figures.topPct };
}

/** The most the topics page lists (CarouselV3: five). */
export const TOPIC_ROWS = 5;

export type TopicsPageView =
  /** v1: the topics by share of sessions, most first. */
  | { kind: 'pct'; topics: WrapTopic[] }
  /** v2: the top topic and its sessions, never a percentage (as the letter). */
  | { kind: 'sessions'; top: WrapTopTopic };

/** The topics as the letter's topics scene reads them; null when there are none. */
export function selectTopicsPage(l: WrapLetter): TopicsPageView | null {
  const v = selectTopics(l);
  if (v.top !== undefined) return v.top ? { kind: 'sessions', top: v.top } : null;
  return v.topics.length ? { kind: 'pct', topics: v.topics.slice(0, TOPIC_ROWS) } : null;
}

export type RatingPageView = {
  value: number;
  count: number;
  /** The PM's carousel quote, its byline "A mentee"; null: stars only (backend, 13 Dec). */
  quote: PublicWrapQuote | null;
};

/**
 * Null rating: nothing to draw, the page is skipped. The backend lists the
 * page only with a rating; this is the guard. The quote is public output, so
 * it goes through toPublicQuote and never carries the mentee's name.
 */
export function selectRatingPage(l: WrapLetter): RatingPageView | null {
  const r = l.figures.rating;
  if (!r) return null;
  const q = l.content.carouselQuote;
  return { value: r.value, count: r.count, quote: q ? toPublicQuote(q) : null };
}

/** The archetype as the letter names it, its line said about the mentor (wrapCarousel). */
export type ArchetypePageView = ArchetypeView;

export function selectArchetypePage(l: WrapLetter): ArchetypePageView | null {
  const v = selectArchetype(l);
  if (!v) return null;
  // A v1 letter has no key: the stamp's own lookup finds it by the glyph.
  const key = v.stamp.key ?? stampKey(v.stamp);
  return { ...v, line: archetypeLine(key, v.line, l.mentor.firstName) };
}

export type PsPageView = {
  /** The year a reader would be applying for: the edition's next. */
  applyYear: number;
  /** The mentor's profile, as printed: host and path, no scheme or tracking. */
  url: string;
  /** The type step that keeps the address on one line above the footer. */
  urlSize: UrlSize;
};

export type UrlSize = 'md' | 'sm' | 'xs';

/* The address runs in the uppercase mono face (about 0.74em a character with
   its tracking) across a 360px line. Each step's budget keeps it on one line
   (measured: 338, 340 and 333px), so a long handle never reaches the footer. */
const URL_MAX = 50; // at 9px, the last step
const URL_FIT: readonly (readonly [UrlSize, number])[] = [
  ['md', 38], // 12px
  ['sm', 46], // 10px
  ['xs', URL_MAX],
];

/** Shrinks a long address a step at a time, then shortens it in the middle,
    keeping the host's start and the handle's end, never clipping it. */
export function fitUrl(url: string): { url: string; urlSize: UrlSize } {
  for (const [urlSize, max] of URL_FIT) {
    if (url.length <= max) return { url, urlSize };
  }
  const tail = Math.floor((URL_MAX - 1) / 2);
  const head = URL_MAX - 1 - tail;
  return { url: `${url.slice(0, head)}\u2026${url.slice(-tail)}`, urlSize: 'xs' };
}

/** "https://app.edufurther.org/mentors/x?utm_…" → "app.edufurther.org/mentors/x". */
export function printedUrl(href: string): string {
  try {
    const u = new URL(href);
    return `${u.host}${u.pathname.replace(/\/$/, '')}`;
  } catch {
    return href.replace(/^[a-z]+:\/\//i, '').replace(/[?#].*$/, '');
  }
}

export const selectPsPage = (l: WrapLetter): PsPageView => ({
  applyYear: l.edition.year + 1,
  ...fitUrl(printedUrl(l.mentor.profileUrl)),
});
