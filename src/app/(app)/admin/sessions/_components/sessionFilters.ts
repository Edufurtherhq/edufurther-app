import {
  DEFAULT_SESSION_SORT,
  type SessionSearch,
  type SessionSort,
  type SessionStatus,
} from '@/lib/api/data/adminSessions';
import type { SESSION_FILTERS } from '@/lib/copy/adminSessions';
import { addDays, dayKey } from '@/lib/utils/slots';
import { dayBounds } from '@/lib/utils/timezones';

export type DatePreset = keyof typeof SESSION_FILTERS.date.options;

/** What the admin has picked: the typed search, the tile's status, the date and the sort. */
export type SessionFilters = {
  status: SessionStatus | null;
  date: DatePreset;
  sort: SessionSort;
};

export const NO_SESSION_FILTERS: SessionFilters = {
  status: null,
  date: 'all',
  sort: DEFAULT_SESSION_SORT,
};

/** The first and last day (YYYY-MM-DD, inclusive) a preset covers, from today; null for Any time. */
export function presetDays(p: DatePreset, today: string): [string, string] | null {
  switch (p) {
    case 'today':
      return [today, today];
    case 'next7':
      return [today, addDays(today, 6)];
    case 'last7':
      return [addDays(today, -6), today];
    case 'last30':
      return [addDays(today, -29), today];
    default:
      return null;
  }
}

/**
 * The search the tiles and the list send: the days in the admin's own zone,
 * from the start of the first to the end of the last, each with its offset.
 */
export function sessionSearch(q: string, date: DatePreset, zone: string, now: Date): SessionSearch {
  const days = presetDays(date, dayKey(now.toISOString(), zone));
  const b = days ? dayBounds(days[0], days[1], zone) : null;
  return { q, dateFrom: b?.from ?? null, dateTo: b?.to ?? null };
}

/**
 * A tile picked: Awaiting approval reads oldest deadline first ("Waiting
 * longest"); leaving it, that sort goes back to the default.
 */
export function withStatus(f: SessionFilters, status: SessionStatus | null): SessionFilters {
  if (status === 'pending') return { ...f, status, sort: 'waiting_longest' };
  return {
    ...f,
    status,
    sort: f.status === 'pending' && f.sort === 'waiting_longest' ? DEFAULT_SESSION_SORT : f.sort,
  };
}

export const filtersActive = (q: string, f: SessionFilters) =>
  q.trim() !== '' ||
  f.status !== NO_SESSION_FILTERS.status ||
  f.date !== NO_SESSION_FILTERS.date ||
  f.sort !== NO_SESSION_FILTERS.sort;
