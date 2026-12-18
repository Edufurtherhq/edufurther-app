'use client';

import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { components } from '@/lib/api/generated/schema';
import type { BookingAnswer, BookingParty, BookingStatus } from '@/types/booking';
import { toApiStatuses, toBookingStatus, toParty } from './bookings';
import type { MissedReasonCode } from './missedReason';
import { ApiError, apiError, retryOnce } from './errors';
import { keys } from './keys';
import { loadMoreOf, useStaleCursorRestart } from './loadMore';
import { api } from './http';
import { toAnswer } from './sessionAnswers';

type Schemas = components['schemas'];
type WireAdminSessionParty = Schemas['AdminSessionPartyRead'];
type WireAdminSessionParticipant = Schemas['AdminSessionDrawerPartyRead'];
type WireAdminSessionRow = Schemas['AdminSessionRowRead'];
type WireAdminSessionDetail = Schemas['AdminSessionRead'];

/**
 * Admin Sessions, the session tracker (decision 388): the view models its
 * components draw, the wire mapping and the page's hooks. A party maps
 * through the members' own `toParty`, a status through `toBookingStatus`, so
 * a session reads the same on every screen.
 */

/** Ours, not the wire's: `pending` is pending_mentor_approval, `noShow` is no_show. */
export type SessionStatus = BookingStatus;
export type AttendanceStatus = BookingParty['attendance'];
export type SessionReasonCode = components['schemas']['SessionReasonCode'];
export type SessionActor = NonNullable<Schemas['AdminSessionEventRead']['actor']>;
export type SessionSort = Schemas['AdminSessionSort'];
export const DEFAULT_SESSION_SORT: SessionSort = 'newest_booking';

/** A party to the session: the members' party, and the email an admin may see (null once deleted). */
export type AdminSessionPerson = BookingParty & { email: string | null };

/** One row of the tracker. Instants are ISO; the page formats them in the admin's zone. */
export type AdminSessionRow = {
  id: string;
  /** Null when the mentor has deleted the session type. */
  typeName: string | null;
  mentee: AdminSessionPerson;
  /** `mentor.timeZone` is theirs, for the hour as they see it. */
  mentor: AdminSessionPerson;
  startsAt: string;
  endsAt: string;
  status: SessionStatus;
  requestedAt: string;
  respondBy: string | null;
  /** Who called a cancelled session off; null when unknown. */
  cancelledBy?: SessionActor | null;
};

export type AdminSessionEventKind = Schemas['AdminSessionEventKind'];

export type AdminSessionEvent = {
  kind: AdminSessionEventKind;
  /** Null when the server can't say who. */
  actor: SessionActor | null;
  at: string;
  /** A missed reason's code on `missed_reason_given`, else the session's. */
  reasonCode: SessionReasonCode | MissedReasonCode | null;
  reasonText: string | null;
  fromStartsAt: string | null;
  toStartsAt: string | null;
  /** A move links the sessions either side of it. */
  previousSessionId?: string | null;
  nextSessionId?: string | null;
};

/**
 * A party in the drawer: the person, and how they used the room. Their first
 * Join press is `joinedAt`, whether they're in it now `inRoom`, both from the
 * members' party.
 */
export type AdminSessionParticipant = AdminSessionPerson & {
  leftAt: string | null;
  /** Finished stays only; null with none, and for Meet or a custom link. */
  minutesInRoom: number | null;
  missedReason: { code: MissedReasonCode; note: string | null; sentAt: string } | null;
};

export type AdminSessionDetail = Omit<AdminSessionRow, 'mentee' | 'mentor'> & {
  mentee: AdminSessionParticipant;
  mentor: AdminSessionParticipant;
  topic: string | null;
  bookingMessage: string | null;
  /** Both parties in the room together; null when not measured. */
  measuredMinutes: number | null;
  answers: BookingAnswer[];
  events: AdminSessionEvent[];
};

export type SessionStatusCounts = Record<SessionStatus, number>;

export type AdminSessionsSummary = {
  counts: SessionStatusCounts;
  total: number;
  /** Requests whose deadline is 2 h away or less (the server's count). */
  respondSoon: number;
  /** Confirmed and starting within 24 h. */
  startingSoon: number;
};

const toPerson = (p: WireAdminSessionParty): AdminSessionPerson => ({
  ...toParty(p),
  // Dropped here for a deleted account, as toParty drops the name.
  email: p.deleted ? null : (p.email ?? null),
});

export function toSessionRow(w: WireAdminSessionRow): AdminSessionRow {
  return {
    id: w.id,
    typeName: w.session_type?.name?.trim() || null,
    mentee: toPerson(w.mentee),
    mentor: toPerson(w.mentor),
    startsAt: w.starts_at,
    endsAt: w.ends_at,
    status: toBookingStatus(w.status),
    requestedAt: w.requested_at,
    respondBy: w.respond_by,
    cancelledBy: w.status === 'cancelled' ? w.cancelled_by : null,
  };
}

const toParticipant = (p: WireAdminSessionParticipant): AdminSessionParticipant => ({
  ...toPerson(p),
  leftAt: p.left_at ?? null,
  minutesInRoom: p.time_in_room_minutes ?? null,
  // Their own words: dropped with the rest of a deleted account.
  missedReason:
    p.missed_reason && !p.deleted
      ? {
          code: p.missed_reason.reason,
          note: p.missed_reason.note?.trim() || null,
          sentAt: p.missed_reason.created_at,
        }
      : null,
});

/** The drawer's read (#851): the row's mapping, the stays, the answers and the events. */
export function toSessionDetail(w: WireAdminSessionDetail): AdminSessionDetail {
  return {
    ...toSessionRow(w),
    topic: w.topic?.trim() || null,
    bookingMessage: w.booking_message?.trim() || null,
    mentee: toParticipant(w.mentee),
    mentor: toParticipant(w.mentor),
    measuredMinutes: w.measured_minutes,
    answers: w.answers.map(toAnswer),
    events: w.events.map((e) => ({
      kind: e.kind,
      actor: e.actor,
      at: e.at,
      reasonCode: e.reason_code ?? null,
      reasonText: e.reason_text ?? null,
      fromStartsAt: e.from_starts_at ?? null,
      toStartsAt: e.to_starts_at ?? null,
      previousSessionId: e.previous_session_id ?? null,
      nextSessionId: e.next_session_id ?? null,
    })),
  };
}

/** What the tiles and the list are searched by: q and the days, as instants with an offset. */
export type SessionSearch = { q: string; dateFrom: string | null; dateTo: string | null };
export type SessionListQuery = SessionSearch & { status: SessionStatus | null; sort: SessionSort };

const searchParams = (s: SessionSearch) => ({
  q: s.q || undefined,
  date_from: s.dateFrom ?? undefined,
  date_to: s.dateTo ?? undefined,
});

const me = (adminId: string | null) => adminId ?? 'none';

/** 25 rows a page (the API allows up to 50, default 10). */
export const SESSIONS_PAGE_SIZE = 25;

/** GET /admin/sessions/summary: the tiles' counts and notes. They follow q and the dates, never the status. */
export function useAdminSessionsSummary(adminId: string | null, search: SessionSearch) {
  return useQuery({
    queryKey: keys.admin.sessionsSummary(me(adminId), search.q, search.dateFrom, search.dateTo),
    queryFn: async ({ signal }): Promise<AdminSessionsSummary> => {
      const { data, error, response } = await api.GET('/api/v1/admin/sessions/summary', {
        params: { query: searchParams(search) },
        signal,
      });
      if (!response.ok || !data) throw apiError(response.status, error, response);
      const counts = Object.fromEntries(
        Object.entries(data.counts).map(([s, n]) => [toBookingStatus(s as never), n]),
      ) as SessionStatusCounts;
      return {
        counts,
        total: data.total,
        respondSoon: data.respond_soon,
        startingSoon: data.starting_soon,
      };
    },
    enabled: adminId !== null,
    // A new search keeps the last counts on the tiles while it loads.
    placeholderData: keepPreviousData,
    retry: retryOnce,
  });
}

/**
 * GET /admin/sessions: one page of 25 at a time, "Show more" for the next.
 * Every filter and the sort are in the key, so changing one starts again
 * from page 1 with no cursor; a cursor the server refuses (422) does too.
 */
export function useAdminSessions(adminId: string | null, l: SessionListQuery) {
  const key = keys.admin.sessions(me(adminId), l.q, l.dateFrom, l.dateTo, l.status, l.sort);
  const query = useInfiniteQuery({
    queryKey: key,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam, signal }) => {
      const { data, error, response } = await api.GET('/api/v1/admin/sessions', {
        params: {
          query: {
            ...searchParams(l),
            status: l.status ? toApiStatuses([l.status])[0] : undefined,
            sort: l.sort,
            limit: SESSIONS_PAGE_SIZE,
            cursor: pageParam ?? undefined,
          },
        },
        signal,
      });
      if (!response.ok || !data) throw apiError(response.status, error, response);
      return { rows: data.data.map(toSessionRow), next: data.next_cursor };
    },
    getNextPageParam: (last) => last.next ?? undefined,
    enabled: adminId !== null,
    // A new filter keeps the rows on screen while its first page loads.
    placeholderData: keepPreviousData,
    retry: retryOnce,
  });
  useStaleCursorRestart(query, key);
  return {
    query,
    rows: query.data?.pages.flatMap((p) => p.rows),
    more: loadMoreOf(query),
  };
}

/** GET /admin/sessions/{id}: the drawer's detail. A 404 (no such session) is never retried. */
export function useAdminSession(adminId: string | null, id: string | null) {
  return useQuery({
    queryKey: keys.admin.session(me(adminId), id ?? ''),
    queryFn: async ({ signal }) => {
      const { data, error, response } = await api.GET('/api/v1/admin/sessions/{session_id}', {
        params: { path: { session_id: id! } },
        signal,
      });
      if (!response.ok || !data) throw apiError(response.status, error, response);
      return toSessionDetail(data);
    },
    enabled: adminId !== null && id !== null,
    retry: retryOnce,
  });
}

/** The read said there's no such session (404), not that it failed. */
export const isSessionMissing = (e: unknown) => e instanceof ApiError && e.status === 404;
