import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { components } from '@/lib/api/generated/schema';
import {
  LIVE_POLL_MS,
  pollInterval,
  ROOM_POLL_MS,
  toSessionRoom,
  useSessionRoom,
} from './sessionRoom';

type SessionRead = components['schemas']['SessionRead'];

const get = vi.fn();
vi.mock('./http', () => ({
  api: { GET: (...a: unknown[]) => get(...a) },
}));
vi.mock('./session', () => ({
  useSession: () => ({ status: 'present', userId: 'me' }),
  sessionKey: () => 'me',
}));

const party = (id: string, first: string, joinedAt: string | null = null) => ({
  id,
  deleted: false,
  first_name: first,
  last_name: 'Okafor',
  avatar_url: null,
  cover_art: 'none' as const,
  avatar_focus: null,
  timezone: 'Africa/Lagos',
  joined_at: joinedAt,
  attendance_status: 'pending' as const,
});

// A 30-minute call at 17:00 UTC; the window is 16:55–17:15.
const row = (myJoin: string | null = null): SessionRead => ({
  id: 's1',
  mentor_id: 'me',
  mentee_id: 'them',
  missed_reason_sent: false,
  mentor: party('me', 'Gbenga', myJoin),
  mentee: party('them', 'Amara'),
  session_type_id: 'st1',
  session_type: { id: 'st1', name: '  1:1 call ' },
  status: 'confirmed',
  starts_at: '2026-10-04T17:00:00Z',
  duration_minutes: 30,
  topic: null,
  booking_message: null,
  meeting_provider: 'daily',
  meeting_url: null,
  respond_by: null,
  join_opens_at: '2026-10-04T16:55:00Z',
  join_closes_at: '2026-10-04T17:15:00Z',
  created_at: '2026-09-20T09:00:00Z',
  mentee_attendance_rate: null,
  mentee_attendance_sessions: 0,
});

const ok = (data: unknown) => ({ data, error: undefined, response: { ok: true, status: 200 } });

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
beforeEach(() => {
  get.mockReset();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

describe('toSessionRoom', () => {
  it('models both people, the offering’s name and the venue', () => {
    const r = toSessionRoom(row(), 'me');
    expect(r.booking.side).toBe('mentor');
    expect(r.me.firstName).toBe('Gbenga');
    expect(r.booking.other.firstName).toBe('Amara');
    expect(r.typeName).toBe('1:1 call');
    expect(r.booking.provider).toBe('daily');
  });
});

describe('toSessionRoom: getting in (decision 392)', () => {
  it('maps each party’s entry trouble and when the session moved to Google Meet', () => {
    const r = toSessionRoom(
      {
        ...row(),
        meeting_provider: 'google_meet',
        moved_to_meet_at: '2026-10-04T17:04:00Z',
        mentor: { ...party('me', 'Gbenga'), entry_trouble: null },
        mentee: { ...party('them', 'Amara'), entry_trouble: true },
      },
      'me',
    );
    expect(r.booking.movedToMeetAt).toBe('2026-10-04T17:04:00Z');
    expect(r.booking.other.entryTrouble).toBe(true);
    expect(r.me.entryTrouble).toBeNull();
    expect(toSessionRoom(row(), 'me').booking.movedToMeetAt).toBeNull();
  });
});

describe('toSessionRoom: the missed reason', () => {
  it('says whether the viewer has already told us why they missed it', () => {
    expect(toSessionRoom(row(), 'me').missedReasonSent).toBe(false);
    expect(toSessionRoom({ ...row(), missed_reason_sent: true }, 'me').missedReasonSent).toBe(true);
  });
});

describe('pollInterval', () => {
  const at = (iso: string) => new Date(`2026-10-04T${iso}Z`);
  const room = (over: Partial<SessionRead> = {}) => toSessionRoom({ ...row(), ...over }, 'me');

  it('is quick while someone may arrive, slow while far off or settling, off once final', () => {
    // Arrivals open (decision 392: entry trouble and a move reach the page in 5 s).
    expect(LIVE_POLL_MS).toBe(5_000);
    expect(pollInterval(room(), at('16:56:00'))).toBe(LIVE_POLL_MS);
    expect(pollInterval(room(), at('17:05:00'))).toBe(LIVE_POLL_MS);
    // Arrivals closed, still running: a quarter-minute, as before.
    expect(ROOM_POLL_MS).toBe(15_000);
    expect(pollInterval(room(), at('17:20:00'))).toBe(ROOM_POLL_MS);
    expect(pollInterval(room(), at('12:00:00'))).toBe(60_000);
    expect(pollInterval(room(), at('18:00:00'))).toBe(60_000);
    expect(pollInterval(room({ status: 'completed' }), at('18:00:00'))).toBe(false);
    expect(pollInterval(room({ status: 'cancelled' }), at('12:00:00'))).toBe(false);
    expect(pollInterval(undefined)).toBe(false);
  });

  it('5 s only on an EduFurther video session not yet moved; 15 s for any other while arrivals are open', () => {
    // Nothing else can have entry trouble or a move to reach the other person.
    for (const over of [
      { meeting_provider: 'google_meet' as const },
      { meeting_provider: 'zoom' as const },
      { meeting_provider: null },
      { meeting_provider: 'google_meet' as const, moved_to_meet_at: '2026-10-04T17:04:00Z' },
    ]) {
      expect(pollInterval(room(over), at('16:56:00')), JSON.stringify(over)).toBe(ROOM_POLL_MS);
      expect(pollInterval(room(over), at('17:05:00')), JSON.stringify(over)).toBe(ROOM_POLL_MS);
    }
    expect(pollInterval(room({ moved_to_meet_at: null }), at('17:05:00'))).toBe(LIVE_POLL_MS);
  });
});

describe('back on the page after Join', () => {
  it('re-reads the room on return, even inside the fresh window, so Joined and Rejoin show at once', async () => {
    get.mockResolvedValueOnce(ok(row())).mockResolvedValueOnce(ok(row('2026-10-04T16:57:00Z')));
    const { result } = renderHook(() => useSessionRoom('s1', 'me'), { wrapper });
    await waitFor(() => expect(result.current.data?.me.joinedAt).toBeNull());
    // Join opened the call in a new tab; this one comes back into view.
    act(() => focusManager.setFocused(true));
    await waitFor(() => expect(result.current.data?.me.joinedAt).toBe('2026-10-04T16:57:00Z'));
    expect(get).toHaveBeenCalledTimes(2);
    act(() => focusManager.setFocused(undefined));
  });
});
