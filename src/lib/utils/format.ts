/** Formatting shared by several levels. Pure; no components, no data. */
import { dayKey, zoneDate } from './slots';
import { plural } from '@/lib/copy/common';

export function sessionsLabel(n: number): string {
  if (n === 0) return 'No sessions yet';
  if (n === 1) return '1 session';
  return `${n} sessions`;
}

/** "4.9" — one decimal, the scale the backend documents as X/5. */
export function formatRating(r: number): string {
  return r.toFixed(1);
}

/** The real minus sign (U+2212), never a hyphen: the designs' "−1" / "−0.4". */
export const MINUS = '−';

/** A signed change: "+3", "−0.9 pts". `body` is the magnitude as shown, without a sign. */
export const signed = (n: number, body: string) =>
  n > 0 ? `+${body}` : n < 0 ? `${MINUS}${body}` : body;

/**
 * A span of time, short and readable at a glance: "45 min", "1.5 h", "3 days"
 * (minutes under an hour, hours under two days, then days; one decimal).
 * For medians and durations anywhere, not a clock time.
 */
export function formatDuration(seconds: number): string {
  if (seconds < 3600) return `${Math.max(1, Math.round(seconds / 60))} min`;
  if (seconds < 2 * 86_400) return `${formatDecimal(seconds / 3600)} h`;
  const days = formatDecimal(seconds / 86_400);
  return `${days} ${days === '1' ? 'day' : 'days'}`;
}

const TENTHS = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** One decimal place, always shown: 33.6, 5.0 (the wrap's share and rating). */
export function formatTenths(n: number): string {
  return TENTHS.format(n);
}

/** A whole-number count with thousands separators: 7320 → "7,320". */
export function formatCount(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/**
 * An instant formatted in `timeZone` (this device's when absent), in en-US:
 * the one place a date's pieces are read for a label or a chip.
 */
// One formatter per zone and options: lists (reviews, chips, rows) format per item.
const zoneFormats = new Map<string, Intl.DateTimeFormat>();

export function formatInZone(
  instant: string | Date,
  timeZone: string | undefined,
  opts: Intl.DateTimeFormatOptions,
): string {
  const key = `${timeZone ?? ''}|${JSON.stringify(opts)}`;
  let f = zoneFormats.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { ...opts, timeZone });
    zoneFormats.set(key, f);
  }
  return f.format(new Date(instant));
}

/** "Mon" (short) or "Monday" (long): an instant's weekday in `timeZone`. */
export function weekdayIn(
  isoInstant: string,
  timeZone: string,
  width: 'short' | 'long' = 'short',
): string {
  return formatInZone(isoInstant, timeZone, { weekday: width });
}

/**
 * An instant as "Oct 12": a deletion date, a session's day in the review flow
 * and the review note, a mentor's last session. In `timeZone` (the page's
 * zone) when given, else this device's. `year`: `always` "Oct 12, 2026";
 * `auto` only when it isn't `now`'s year in that zone; absent, never.
 */
export function formatShortDate(
  isoInstant: string,
  timeZone?: string,
  { year, now = new Date() }: { year?: 'auto' | 'always'; now?: Date } = {},
): string {
  const yearOf = (d: string | Date) => formatInZone(d, timeZone, { year: 'numeric' });
  const withYear = year === 'always' || (year === 'auto' && yearOf(isoInstant) !== yearOf(now));
  return formatInZone(isoInstant, timeZone, {
    month: 'short',
    day: 'numeric',
    ...(withYear && { year: 'numeric' }),
  });
}

/**
 * A calendar date (YYYY-MM-DD, already in the viewer's zone — see
 * utils/slots.ts) as "Mon" / "Sep 28". Formatted in UTC on purpose: the date is
 * not an instant, and reading it in a zone would move it a day for anyone east
 * of UTC+12.
 */
export function formatDay(isoDate: string) {
  const d = new Date(`${isoDate}T12:00:00Z`);
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-US', { ...o, timeZone: 'UTC' }).format(d);
  return { weekday: fmt({ weekday: 'short' }), date: fmt({ month: 'short', day: 'numeric' }) };
}

/**
 * A calendar date (YYYY-MM-DD) as "December 20", read in UTC as `formatDay`
 * is, so it never moves a day. With `weekday`: "Monday, December 20", or
 * "Monday, Dec 20" with `month: 'short'`. Anything that isn't a date comes
 * back as given.
 */
export function formatLongDay(
  isoDate: string,
  { weekday = false, month = 'long' }: { weekday?: boolean; month?: 'long' | 'short' } = {},
): string {
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return formatInZone(d, 'UTC', { ...(weekday && { weekday: 'long' }), month, day: 'numeric' });
}

/**
 * A calendar date (YYYY-MM-DD) as a letter is dated: "1 December 2026", or
 * "1 Dec 2026" short (the wrap letter's letterhead); "1 Jan" with
 * `year: false`. UTC, as `formatLongDay`, so it never moves a day. Anything
 * that isn't a date comes back as given.
 */
export function formatLetterDate(
  isoDate: string,
  month: 'long' | 'short' = 'long',
  { year = true }: { year?: boolean } = {},
): string {
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month,
    ...(year && { year: 'numeric' }),
    timeZone: 'UTC',
  }).format(d);
}

/**
 * A calendar date (YYYY-MM-DD) as its month and year: "Sept 2024" short (the
 * wrap's "Mentor since"), "September 2024" long. UTC, as `formatLetterDate`.
 */
export function formatMonthYear(isoDate: string, month: 'long' | 'short' = 'short'): string {
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-GB', { month, year: 'numeric', timeZone: 'UTC' }).format(d);
}

const decimalFormats = new Map<number, Intl.NumberFormat>();

/** A number with at most `digits` decimals and separators: 2160 → "2,160", 33.6 → "33.6". */
export function formatDecimal(n: number, digits = 1): string {
  let f = decimalFormats.get(digits);
  if (!f) {
    f = new Intl.NumberFormat('en-US', { maximumFractionDigits: digits });
    decimalFormats.set(digits, f);
  }
  return f.format(n);
}

/**
 * An instant as "Mon, Sep 28" in the given zone — the weekday matters in a
 * confirm dialog, where "Sep 28" alone makes someone open a calendar to check
 * which day they are giving up.
 *
 * Unlike `formatDay`, this takes an instant, so it reads it in the zone rather
 * than in UTC.
 */
export function dayLabel(isoInstant: string, timeZone: string): string {
  return formatInZone(isoInstant, timeZone, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatTime(isoInstant: string, timeZone: string): string {
  return formatInZone(isoInstant, timeZone, { hour: 'numeric', minute: '2-digit' })
    .replace('AM', 'am')
    .replace('PM', 'pm');
}

/**
 * A start and end time in one zone: "6:00 – 6:30 pm", "4:00 to 4:45 pm". With
 * `shareHalf`, am/pm shows once when both ends share it ("11:30 am – 12:30 pm"
 * keeps both); without, every end keeps its own ("5:00 pm to 6:00 pm").
 */
export function timeSpan(
  startIso: string,
  endIso: string,
  timeZone: string,
  sep = ' to ',
  shareHalf = true,
): string {
  const start = formatTime(startIso, timeZone);
  const end = formatTime(endIso, timeZone);
  const same = shareHalf && start.slice(-2) === end.slice(-2);
  return `${same ? start.slice(0, -3) : start}${sep}${end}`;
}

/** "Today, 12:00 pm" · "Tomorrow, 4:00 pm" · "Tue, Sep 29, 12:00 pm" — in the viewer's zone. */
export function formatNextAvailable(
  isoInstant: string,
  timeZone: string,
  now = new Date(),
): string {
  const time = formatTime(isoInstant, timeZone);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const day = dayKey(isoInstant, timeZone);
  if (day === dayKey(now, timeZone)) return `Today, ${time}`;
  if (day === dayKey(tomorrow, timeZone)) return `Tomorrow, ${time}`;
  return `${dayLabel(isoInstant, timeZone)}, ${time}`;
}

/**
 * Whole calendar days from `from` to `to` in `timeZone`: positive when `to`
 * is a later day, negative when earlier. By calendar date, not 24-hour steps:
 * DST days are 23 or 25 hours, and 11:59 pm and 12:01 am are a day apart.
 */
export function calendarDaysBetween(
  from: string | Date,
  to: string | Date,
  timeZone: string,
): number {
  const dayNumber = (d: string | Date) => {
    const p = zoneDate(d, timeZone);
    return Date.UTC(p.year, p.month - 1, p.day) / 86_400_000;
  };
  return dayNumber(to) - dayNumber(from);
}

/** Minutes from one instant to another; negative when `to` is earlier. Not rounded. */
export const minutesBetween = (from: string | Date | number, to: string | Date | number) =>
  (new Date(to).getTime() - new Date(from).getTime()) / 60_000;

/**
 * Mentor Profile.dc.html "Similar mentors": "Free today" · "Free tomorrow" ·
 * "Free Thu" (within the week) · "Free Oct 9", in the viewer's zone. Every
 * session is free until paid sessions ship (product rule, 2026-09-27).
 */
export function formatFreeDay(isoInstant: string, timeZone: string, now = new Date()): string {
  const days = calendarDaysBetween(now, isoInstant, timeZone);
  // A time already past (a stale value, a tab left open) reads as today,
  // never as next week's day of the same name.
  if (days <= 0) return 'Free today';
  if (days === 1) return 'Free tomorrow';
  const day = days <= 6 ? weekdayIn(isoInstant, timeZone) : formatShortDate(isoInstant, timeZone);
  return `Free ${day}`;
}

/**
 * A label as it reads mid-sentence: "Visa and interview" → "visa and
 * interview", but "CV review" and "SOP drafts" keep their capitals.
 */
export function inSentence(label: string): string {
  return /^[A-Z][a-z]/.test(label) ? label[0]!.toLowerCase() + label.slice(1) : label;
}

/**
 * The zone a viewer's times are shown in: the one saved on their account,
 * else the device's. One rule for every screen (Bookings, Session Join,
 * Messages, dashboards, Admin): a member who travels keeps their own days.
 */
export function viewerZone(saved: string | null | undefined, device = deviceTimeZone()): string {
  return saved ?? device;
}

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

/**
 * A country as it reads in a sentence: "the United Kingdom", "Canada". The one
 * rule for every surface (owner, 21 Oct 2026: full names, never "the UK"):
 * the profile header, Settings' preview, Explore cards, match reasons.
 */
export function countryInSentence(country: string): string {
  return /^(United |UK$|UAE$|Netherlands|Philippines|Czech Republic|Bahamas|Gambia)/.test(country)
    ? `the ${country}`
    : country;
}

/** "Studied in the United Kingdom": the profile, match reasons and Explore's country filter. */
export function studiedInLabel(country: string): string {
  return `Studied in ${countryInSentence(country)}`;
}

/**
 * "From Nigeria, studied in the United States", or whichever half is known
 * (Mentor Profile.dc.html header, Mentor Settings.dc.html `previewPlace`).
 */
export function locationLine(from: string | null, studiedIn: string | null): string | null {
  const f = from && countryInSentence(from);
  const s = studiedIn && countryInSentence(studiedIn);
  if (f && s) return `From ${f}, studied in ${s}`;
  if (f) return `From ${f}`;
  if (studiedIn) return studiedInLabel(studiedIn);
  return null;
}

/** The move line's pair, when both ends are known and differ; else null. */
export function movedBetween(
  origin: string | null | undefined,
  study: string | null | undefined,
): { from: string; to: string } | null {
  return origin && study && origin !== study
    ? { from: origin, to: countryInSentence(study) }
    : null;
}

/** "1.2 MB" — the size beside a file's name. */
export function fileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return kb < 1024 ? `${Math.round(kb)} KB` : `${(kb / 1024).toFixed(1)} MB`;
}

/** "just now", "2 minutes ago", "1 hour ago", "3 days ago": how long since an instant. */
export function timeAgo(isoInstant: string, now = new Date()): string {
  const mins = Math.floor(minutesBetween(isoInstant, now));
  if (!Number.isFinite(mins) || mins < 1) return 'just now';
  const [n, unit] =
    mins < 60
      ? [mins, 'minute']
      : mins < 1440
        ? [Math.floor(mins / 60), 'hour']
        : [Math.floor(mins / 1440), 'day'];
  return `${plural(n, unit)} ago`;
}

/**
 * A month of the year by number (1 = January): "November", "Sep" or "N".
 * UTC on a fixed day, so no zone moves it. en-US: en-GB shortens September
 * to "Sept", and the wrap's labels are three letters.
 */
export function monthName(month: number, width: 'long' | 'short' | 'narrow' = 'long'): string {
  const d = new Date(Date.UTC(2026, month - 1, 15));
  return new Intl.DateTimeFormat('en-US', { month: width, timeZone: 'UTC' }).format(d);
}

/**
 * A day of the week by ISO number (1 = Monday … 7 = Sunday): "Wednesday",
 * "Wed" or "W". 5 Jan 2026 is a Monday.
 */
export function weekdayName(isoDay: number, width: 'long' | 'short' | 'narrow' = 'long'): string {
  const d = new Date(Date.UTC(2026, 0, 4 + isoDay));
  return new Intl.DateTimeFormat('en-GB', { weekday: width, timeZone: 'UTC' }).format(d);
}
