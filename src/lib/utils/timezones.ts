/**
 * Time zone labels, offsets and search for TimezonePicker (TimezonePicker.dc.html
 * and its handoff). We store the IANA id; offsets and abbreviations are worked
 * out at display time, for now.
 */
import type { ZoneData } from '@/lib/vendor/tz/zoneData';
import { norm } from './text';

/**
 * Whether Intl will accept this zone. A saved or another account's zone, or a
 * device's, reaches us as text, and `Intl.DateTimeFormat` throws a RangeError
 * on anything that is not a real IANA name, which would take a whole row or
 * screen down over one line of context.
 */
export function isRenderableZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Labels other screens already show ("times in New York (ET)"): kept word for
 * word, so this change moves nothing outside the picker.
 */
const LABELS: Record<string, string> = {
  'Africa/Lagos': 'Lagos (WAT)',
  'Europe/London': 'London (UK)',
  'America/New_York': 'New York (ET)',
  'America/Chicago': 'Chicago (CT)',
  'America/Los_Angeles': 'Los Angeles (PT)',
  'Europe/Berlin': 'Berlin (CET)',
  'Africa/Nairobi': 'Nairobi (EAT)',
  'Asia/Dubai': 'Dubai (GST)',
  'Asia/Kolkata': 'India (IST)',
  'Australia/Sydney': 'Sydney (AET)',
};

/** Intl has no English short name for most African zones (handoff map). */
const AFRICAN_ABBR: Record<string, string> = {
  'Africa/Lagos': 'WAT',
  'Africa/Douala': 'WAT',
  'Africa/Kinshasa': 'WAT',
  'Africa/Accra': 'GMT',
  'Africa/Nairobi': 'EAT',
  'Africa/Addis_Ababa': 'EAT',
  'Africa/Harare': 'CAT',
  'Africa/Lusaka': 'CAT',
  'Africa/Johannesburg': 'SAST',
  'Africa/Cairo': 'EET',
};

/** Shown before any search (design `POP`), then the current zone. */
export const COMMON_ZONES = [
  'Africa/Lagos',
  'Africa/Accra',
  'Africa/Douala',
  'Africa/Nairobi',
  'Europe/London',
  'America/New_York',
  'America/Toronto',
];

/** The design shows at most this many results. */
export const MAX_RESULTS = 80;

export type ZoneRow = {
  id: string;
  label: string;
  region: string;
  offset: string;
  minutes: number;
  hay: string;
};

const cityOf = (id: string) => (id === 'UTC' ? 'UTC' : id.split('/').pop()!.replace(/_/g, ' '));

/** Old ids browsers still report (Chrome's device zone for India is Asia/Calcutta). */
const ALIASES: Record<string, string> = {
  'Asia/Calcutta': 'Asia/Kolkata',
  'Europe/Kiev': 'Europe/Kyiv',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
  'Asia/Istanbul': 'Europe/Istanbul',
  'US/Eastern': 'America/New_York',
  'US/Central': 'America/Chicago',
  'US/Pacific': 'America/Los_Angeles',
};

// A picker open builds ~700 of these; one per zone and style is plenty.
const formatters = new Map<string, Intl.DateTimeFormat | null>();
function formatter(id: string, style: 'short' | 'shortOffset') {
  const key = `${id}|${style}`;
  if (!formatters.has(key)) {
    try {
      formatters.set(key, new Intl.DateTimeFormat('en-US', { timeZone: id, timeZoneName: style }));
    } catch {
      formatters.set(key, null);
    }
  }
  return formatters.get(key) ?? null;
}

function tzPart(id: string, style: 'short' | 'shortOffset', at: Date): string {
  return (
    formatter(id, style)
      ?.formatToParts(at)
      .find((p) => p.type === 'timeZoneName')?.value ?? ''
  );
}

/** "GMT+1", "GMT-4", "GMT+5:30"; "GMT+0" for GMT itself. */
export const offsetOf = (id: string, at = new Date()) =>
  tzPart(id, 'shortOffset', at).replace(/^GMT$/, 'GMT+0');

function minutesOf(offset: string): number {
  const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(offset);
  return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0)) : 0;
}

/** "+01:00", "-04:00", "+05:30": an ISO offset from minutes east of UTC. */
const isoOffset = (min: number) => {
  const a = Math.abs(min);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${min < 0 ? '-' : '+'}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
};

/** A wall-clock time on a day (YYYY-MM-DD, "HH:MM:SS.sss") in a zone, as an instant with its offset. */
function wallInstant(day: string, time: string, zone: string): string {
  const guess = Date.parse(`${day}T${time}Z`);
  // The offset at the guess, then again at the instant it points to: right across a DST change.
  let min = minutesOf(offsetOf(zone, new Date(guess)));
  min = minutesOf(offsetOf(zone, new Date(guess - min * 60_000)));
  return `${day}T${time}${isoOffset(min)}`;
}

/**
 * The first and last instant of a run of days (YYYY-MM-DD, inclusive) in a
 * zone, each with the zone's offset: a "from the start of this day to the end
 * of that one" filter, as the API wants it.
 */
export function dayBounds(from: string, to: string, zone: string): { from: string; to: string } {
  return {
    from: wallInstant(from, '00:00:00.000', zone),
    to: wallInstant(to, '23:59:59.999', zone),
  };
}

/** "Lagos (WAT)", "Toronto (EDT)", or the city alone when there's no short name. */
export const zoneLabel = (id: string): string => labelAt(ALIASES[id] ?? id, new Date());

/** "WAT", "GMT", "EST" at that instant; the offset ("GMT+3") where Intl has no short name. */
export function zoneAbbr(id: string, at = new Date()): string {
  const zone = ALIASES[id] ?? id;
  return AFRICAN_ABBR[zone] ?? tzPart(zone, 'short', at);
}

function labelAt(id: string, at: Date): string {
  if (LABELS[id]) return LABELS[id];
  const short = tzPart(id, 'short', at);
  const abbr = AFRICAN_ABBR[id] ?? (/^(GMT|UTC)/.test(short) ? '' : short);
  return abbr ? `${cityOf(id)} (${abbr})` : cityOf(id);
}

function row(id: string, region: string, extra: string[], at: Date): ZoneRow {
  const label = labelAt(id, at);
  const offset = offsetOf(id, at);
  return {
    id,
    label,
    region,
    offset,
    minutes: minutesOf(offset),
    hay: norm([id, label, region, offset, AFRICAN_ABBR[id] ?? '', ...extra].join(' ')),
  };
}

/**
 * One row per zone: from the dataset (country and cities searchable), else from
 * Intl alone. `ensure` adds rows the dataset lacks (UTC, a saved zone it doesn't
 * list), so they can still be seen and picked.
 */
export function zoneRows(
  data: ZoneData[] | null,
  at = new Date(),
  ensure: string[] = [],
): ZoneRow[] {
  const rows = data
    ? data.map((z) => row(z.id, z.region, [z.country, ...z.cities, ...z.ids], at))
    : intlZones().map((id) =>
        row(id, id.includes('/') ? id.split('/')[0]!.replace(/_/g, ' ') : '', [], at),
      );
  for (const id of new Set(['UTC', ...ensure]))
    if (!rows.some((r) => r.id === id) && formatter(id, 'short'))
      rows.push(row(id, id.includes('/') ? id.split('/')[0]!.replace(/_/g, ' ') : '', [], at));
  return rows.sort((a, b) => a.minutes - b.minutes || a.label.localeCompare(b.label));
}

function intlZones(): string[] {
  let ids: string[] = [];
  try {
    ids = Intl.supportedValuesOf('timeZone');
  } catch {
    ids = [...COMMON_ZONES, ...Object.keys(LABELS)];
  }
  return ids.includes('UTC') ? ids : [...ids, 'UTC'];
}

/** Every word must match; capped at MAX_RESULTS. */
export function searchZones(rows: ZoneRow[], query: string): ZoneRow[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return rows.filter((r) => words.every((w) => r.hay.includes(w))).slice(0, MAX_RESULTS);
}

/** The canonical id for a saved one (Asia/Calcutta → Asia/Kolkata). */
export function canonicalZone(id: string, data: ZoneData[] | null): string {
  const known = ALIASES[id] ?? id;
  return data?.find((z) => z.ids.includes(known))?.id ?? known;
}
