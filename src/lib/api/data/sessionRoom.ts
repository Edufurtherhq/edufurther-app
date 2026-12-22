'use client';

import { useQuery } from '@tanstack/react-query';
import type { components } from '@/lib/api/generated/schema';
import type { Remote } from '@/types/mentor';
import type { SessionRoom } from '@/types/booking';
import { apiError, retryOnce } from './errors';
import { api } from './http';
import { keys } from './keys';
import { toBooking, toParty } from './bookings';
import { remote } from './remote';
import { sessionKey, useSession } from './session';
import { sessionPhase } from '@/lib/utils/sessionPhase';

type SessionRead = components['schemas']['SessionRead'];

/**
 * How often the join page re-reads the session. Presence is `joined_at` on each
 * party (backend reply §1), so polling is the whole of "live": every 5 s
 * while arrivals are open on an EduFurther video session not yet moved (a call
 * that won't open, `entry_trouble`, and a move to Google Meet must reach the
 * other person quickly; decision 392; nothing else can change that fast), a
 * quarter-minute otherwise while arrivals are open and once they have closed and people are still in the call, a
 * minute while it is still ahead (a cancellation should not go unseen) or
 * waiting on the hourly attendance sweep, and never once the outcome is
 * settled. The call page reads the same query; a poll never touches its frame.
 */
export const LIVE_POLL_MS = 5_000;
export const ROOM_POLL_MS = 15_000;
const SLOW_POLL_MS = 60_000;

export function pollInterval(room: SessionRoom | undefined, now = new Date()): number | false {
  if (!room) return false;
  switch (sessionPhase(room.booking, now)) {
    case 'soon':
    case 'ongoing':
      return canMove(room) ? LIVE_POLL_MS : ROOM_POLL_MS;
    case 'closed':
      return ROOM_POLL_MS;
    case 'upcoming':
    case 'settling':
      return SLOW_POLL_MS;
    default:
      return false;
  }
}

/** Only an EduFurther video session not yet moved can have entry trouble or a move. */
const canMove = ({ booking }: SessionRoom) =>
  booking.provider === 'daily' && !booking.movedToMeetAt;

export function toSessionRoom(s: SessionRead, viewerId: string): SessionRoom {
  const booking = toBooking(s, viewerId);
  return {
    booking,
    me: toParty(booking.side === 'mentor' ? s.mentor : s.mentee),
    typeName: s.session_type?.name?.trim() || null,
    missedReasonSent: s.missed_reason_sent ?? false,
  };
}

/**
 * One session for the join page (GET /sessions/{id}), re-read on `pollInterval`.
 * TanStack pauses the interval while the tab is hidden
 * (`refetchIntervalInBackground` is off) and refetches on focus, so a page left
 * in a background tab costs nothing. On focus **always**, not only once stale:
 * Join opens the call in a new tab (#207), and coming back to this one should
 * show "Joined" and Rejoin at once, even within `staleTime`.
 */
export function useSessionRoom(id: string, userId: string | null): Remote<SessionRoom> {
  const session = useSession();
  const enabled = !!userId && session.status !== 'unknown';
  const query = useQuery({
    queryKey: keys.bookings.room(id, sessionKey(session)),
    enabled,
    queryFn: async ({ signal }) => {
      const { data, error, response } = await api.GET('/api/v1/sessions/{session_id}', {
        params: { path: { session_id: id } },
        signal,
      });
      if (!data) throw apiError(response.status, error);
      return toSessionRoom(data, userId!);
    },
    staleTime: 10_000,
    refetchOnWindowFocus: 'always',
    refetchInterval: (q) => pollInterval(q.state.data),
    networkMode: 'always',
    retry: retryOnce,
  });
  return remote(query, () => void query.refetch(), enabled);
}
