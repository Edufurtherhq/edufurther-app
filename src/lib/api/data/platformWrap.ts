'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Remote } from '@/types/mentor';
import { publicPhoto } from '@/lib/utils/publicPhoto';
import { ApiError, apiError, normaliseError, retryOnce } from './errors';
import { keys } from './keys';
import { api } from './http';
import { isPreviewing } from './previewStore';
import { sessionKey, useSession } from './session';
import { toQuote, toWrapFlags, type WrapFlags, type WrapTopic } from './wraps';
import type { WirePlatformCountry, WirePlatformMentor, WirePlatformWrap } from './wrapsWire';

/**
 * The Platform wrap (PRD 32 PR 7): EduFurther's year in figures, the mentors
 * who held sessions, and the team's words. Two reads, one shape:
 * - `/wraps/{key}/platform`, signed in (an approved mentor), no-store;
 * - `/wraps/public/{year}`, anyone, cached up to 5 minutes, 429 when busy.
 * Both answer 404 while the switch is off: `none`, never an error.
 *
 * Owner rule: no mentee is named in a public output. The public mapper drops
 * every quote's first name whatever the payload carries, so a name can't
 * reach the page by mistake.
 */

/** Who the wrap is being read for: a signed-in mentor, or anyone (the public link). */
export type PlatformAudience = 'member' | 'public';

export type PlatformCountry = { code: string; name: string; mentees: number };

export type PlatformMentor = {
  firstName: string;
  /** Where they live now (ISO 3166-1 alpha-2), or null. */
  countryCode: string | null;
  countryName: string | null;
  avatarUrl: string | null;
};

/** A mentee's words. `firstName` is always null for the public audience. */
export type PlatformQuote = {
  reviewId: string;
  text: string;
  firstName: string | null;
  recommendScore: number;
};

export type PlatformYear = { year: number; sessions: number; sessionsBooked: number };

export type PlatformFigures = {
  mentees: number;
  mentors: number;
  pairs: number;
  minutes: number;
  /** Derived: whole hours, rounded down. */
  hours: number;
  /** Derived: minutes as days, to the nearest half. */
  days: number;
  /** Held (completed) sessions. */
  sessions: number;
  /** Every session requested in the window: what the Sessions scene shows (owner). */
  sessionsBooked: number;
  avgSessionMinutes: number;
  shareOfAllTimePct: number;
  /** Every year with any, oldest first. */
  bookedByYear: PlatformYear[];
  /** 12 entries of held sessions, January first. */
  months: number[];
  /** 7 entries of held sessions, Monday first. */
  weekdays: number[];
  /** 1–12, or null with no sessions. */
  busiestMonth: number | null;
  /** ISO weekday 1 = Monday … 7, or null with no sessions. */
  favouriteDay: number | null;
  favouriteDayPct: number;
  /** At most 6, most first. */
  topics: WrapTopic[];
  /** At most 7, most first. */
  origins: PlatformCountry[];
  /** At most 5, most first. */
  destinations: PlatformCountry[];
  rating: { value: number; count: number } | null;
};

export type PlatformContent = {
  wins: number | null;
  winsLine: string | null;
  /** The Shipped kicker, e.g. "Aug - Nov 2026". */
  shippedPeriod: string | null;
  /** Null: the app's neutral line. */
  journeysLine: string | null;
  /** At most 10. */
  shipped: { icon: string; name: string }[];
  /** At most 3, the team's order. */
  quotes: PlatformQuote[];
};

export type PlatformWrap = {
  audience: PlatformAudience;
  edition: {
    key: string;
    year: number;
    designVersion: string;
    windowStart: string;
    windowEnd: string;
    flags: WrapFlags;
  };
  figures: PlatformFigures;
  /** Those with a photo first, then by first name (the server's order). */
  mentors: PlatformMentor[];
  content: PlatformContent;
};

// ---- Derived values (pure) ---------------------------------------------------

/** Whole hours, rounded down: "12,400 hours" never claims a part hour. */
export const hoursOf = (minutes: number) => Math.max(0, Math.floor(minutes / 60));

/** Days of talking, to the nearest half (1.5 days, never 1.47). */
export const daysOf = (minutes: number) => Math.max(0, Math.round((minutes / 1440) * 2) / 2);

/** One pin per country on the mentors' map, most mentors first, then by name. */
export type MapPin = { code: string; name: string; mentors: number };

export function mapPins(mentors: readonly PlatformMentor[]): MapPin[] {
  const by = new Map<string, MapPin>();
  for (const m of mentors) {
    if (!m.countryCode) continue;
    const code = m.countryCode.toUpperCase();
    const pin = by.get(code);
    if (pin) pin.mentors += 1;
    else by.set(code, { code, name: m.countryName ?? code, mentors: 1 });
  }
  return [...by.values()].sort((a, b) => b.mentors - a.mentors || a.name.localeCompare(b.name));
}

/** How many faces the thank-you grid draws (the design's 4×4). */
export const THANK_YOU_FACES = 16;

/** The thank-you grid's faces: the server's order (photos first), at most 16. */
export const thankYouFaces = (mentors: readonly PlatformMentor[]) =>
  mentors.slice(0, THANK_YOU_FACES);

// ---- Mapping at the seam -----------------------------------------------------

const toCountry = (c: WirePlatformCountry): PlatformCountry => ({
  code: c.code,
  name: c.name,
  mentees: c.mentees,
});

const toMentor =
  (audience: PlatformAudience) =>
  (m: WirePlatformMentor): PlatformMentor => ({
    firstName: m.first_name,
    countryCode: m.country_code,
    countryName: m.country_name,
    // A guest loads photos only from our own public storage (publicPhoto).
    avatarUrl: audience === 'public' ? publicPhoto(m.avatar_url) : m.avatar_url,
  });

/**
 * The wire's Platform wrap as the app reads it. Lists are capped to what the
 * design draws; a public read never carries a mentee's first name.
 */
export function toPlatformWrap(w: WirePlatformWrap, audience: PlatformAudience): PlatformWrap {
  const { edition: e, figures: f, content: c } = w;
  return {
    audience,
    edition: {
      key: e.key,
      year: e.year,
      designVersion: e.design_version,
      windowStart: e.window_start,
      windowEnd: e.window_end,
      flags: toWrapFlags(e.flags),
    },
    figures: {
      mentees: f.mentees,
      mentors: f.mentors,
      pairs: f.pairs,
      minutes: f.minutes,
      hours: hoursOf(f.minutes),
      days: daysOf(f.minutes),
      sessions: f.sessions,
      sessionsBooked: f.sessions_booked,
      avgSessionMinutes: f.avg_session_minutes,
      shareOfAllTimePct: f.share_of_all_time_pct,
      bookedByYear: f.booked_by_year.map((y) => ({
        year: y.year,
        sessions: y.sessions,
        sessionsBooked: y.sessions_booked,
      })),
      months: [...f.months],
      weekdays: [...f.weekdays],
      busiestMonth: f.busiest_month,
      favouriteDay: f.favourite_day,
      favouriteDayPct: f.favourite_day_pct,
      topics: f.topics
        .slice(0, 6)
        .map((t) => ({ slug: t.slug, displayName: t.display_name, pct: t.pct })),
      origins: f.origins.slice(0, 7).map(toCountry),
      destinations: f.destinations.slice(0, 5).map(toCountry),
      rating: f.rating ? { value: f.rating.value, count: f.rating.count } : null,
    },
    mentors: w.mentors.map(toMentor(audience)),
    content: {
      wins: c.wins,
      winsLine: c.wins_line,
      shippedPeriod: c.shipped_period,
      journeysLine: c.journeys_line,
      shipped: c.shipped.slice(0, 10).map((s) => ({ icon: s.icon, name: s.name })),
      quotes: c.quotes.slice(0, 3).map((q) => {
        const { firstName, ...rest } = toQuote(q);
        // Dropped, not hidden: public output never holds a mentee's name.
        return { ...rest, firstName: audience === 'public' ? null : firstName };
      }),
    },
  };
}

// ---- Reads -------------------------------------------------------------------

/** A read that may be "switched off": `none` is the server's 404. */
export type PlatformWrapRead = Remote<PlatformWrap> & { none: boolean };

/**
 * The Platform wrap for a signed-in mentor (`key` from /wraps/current).
 * Not cached by the browser (no-store); a minute in memory, as the letter.
 */
export function usePlatformWrap(key: string | null, userId: string | null): PlatformWrapRead {
  const session = useSession();
  const enabled = !!key && !!userId && session.status !== 'unknown';
  const query = useQuery({
    queryKey: keys.wraps.platform(key ?? '', sessionKey(session)),
    enabled,
    ...(isPreviewing()
      ? { staleTime: Infinity, refetchOnWindowFocus: false }
      : { staleTime: 60_000 }),
    retry: retryOnce,
    queryFn: async ({ signal }): Promise<PlatformWrap | null> => {
      const { data, error, response } = await api.GET('/api/v1/wraps/{key}/platform', {
        params: { path: { key: key! } },
        signal,
      });
      if (response.status === 404) return null;
      if (!data) throw apiError(response.status, error, response);
      return toPlatformWrap(data, 'member');
    },
  });
  return {
    data: query.data ?? null,
    isLoading: enabled && query.isPending,
    error: query.error ? normaliseError(query.error) : null,
    none: query.data === null,
    retry: () => void query.refetch(),
  };
}

/** The public read may be cached this long (the server's max-age, at most 300 s). */
export const PUBLIC_WRAP_STALE_MS = 300_000;
/** The longest a 429's Retry-After is waited out automatically, once. */
const AUTO_RETRY_CAP_S = 30;

const isBusy = (e: unknown): e is ApiError => e instanceof ApiError && e.status === 429;

/**
 * When a busy public read may be asked for again: `Retry-After` from now
 * (seconds), else 30 s. Exported for the tests.
 */
export function retryAtFor(error: unknown, now: number): number | null {
  if (!isBusy(error)) return null;
  const s = error.retryAfter;
  return now + (s !== undefined && Number.isFinite(s) && s > 0 ? s : AUTO_RETRY_CAP_S) * 1000;
}

export type PublicPlatformWrapRead = PlatformWrapRead & {
  /** A 429 is being waited out: Try again asks once it has passed. */
  waiting: boolean;
};

/**
 * The public Platform wrap for `year`, signed in or not. The same for
 * everyone, so no viewer in its key. A 429 is retried once, after the
 * server's Retry-After (when that is short); after that the error state's
 * Try again waits out what is left of it rather than ask early.
 */
export function usePublicPlatformWrap(year: number | null): PublicPlatformWrapRead {
  const enabled = year !== null;
  const query = useQuery({
    queryKey: keys.wraps.publicYear(year ?? 0),
    enabled,
    staleTime: PUBLIC_WRAP_STALE_MS,
    retry: (count, error) =>
      isBusy(error)
        ? count < 1 && (error.retryAfter ?? AUTO_RETRY_CAP_S) <= AUTO_RETRY_CAP_S
        : retryOnce(count, error),
    retryDelay: (count, error) =>
      isBusy(error)
        ? (error.retryAfter ?? AUTO_RETRY_CAP_S) * 1000
        : Math.min(1000 * 2 ** count, 8000),
    queryFn: async ({ signal }): Promise<PlatformWrap | null> => {
      const { data, error, response } = await api.GET('/api/v1/wraps/public/{year}', {
        params: { path: { year: year! } },
        signal,
      });
      if (response.status === 404) return null;
      if (!data) throw apiError(response.status, error, response);
      return toPlatformWrap(data, 'public');
    },
  });

  // When the last 429 said to come back: from when that error arrived
  // (errorUpdatedAt), so the deadline doesn't move with each render.
  const failedAt = query.errorUpdatedAt;
  const retryAt = useMemo(() => retryAtFor(query.error, failedAt), [query.error, failedAt]);

  const [waiting, setWaiting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const { refetch } = query;
  const retry = () => {
    if (timer.current) return;
    const wait = retryAt === null ? 0 : retryAt - Date.now();
    if (wait <= 0) return void refetch();
    setWaiting(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setWaiting(false);
      void refetch();
    }, wait);
  };

  // Try again shows the loading state again, not the old error, while it asks.
  const isLoading = enabled && (query.isPending || waiting || (query.isError && query.isFetching));
  return {
    data: query.data ?? null,
    isLoading,
    error: query.error && !isLoading ? normaliseError(query.error) : null,
    none: query.data === null,
    waiting,
    retry,
  };
}
