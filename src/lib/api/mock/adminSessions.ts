import type { components } from '@/lib/api/generated/schema';
import { isUuid } from '@/lib/utils/text';
import { offsetPage } from './paging';
import { mockParty } from './parties';

type S = components['schemas'];
type Status = S['SessionStatus'];
type Attendance = S['AttendanceStatus'];
type WireAdminSessionParty = S['AdminSessionPartyRead'];
type WireAdminSessionParticipant = S['AdminSessionDrawerPartyRead'];
type WireAdminSessionRow = S['AdminSessionRowRead'];
type WireAdminSessionDetail = S['AdminSessionRead'];
type WireAdminSessionEvent = S['AdminSessionEventRead'];
type WireAdminSessionsPage = S['Page_AdminSessionRowRead_'];
type WireAdminSessionsSummary = S['AdminSessionsSummaryRead'];
type WireSessionActor = NonNullable<WireAdminSessionEvent['actor']>;

/**
 * The phase A session tracker (ENABLE_MOCK_API=1 only): 40 sessions across
 * every status, timed from the server's start so countdowns move as a real
 * day would. Among them: requests about to lapse (one migrated, with no
 * respond-by), a moved chain (only its latest is listed; the first id finds
 * it), a session whose type was deleted, a mentee who deleted their account,
 * and both kinds of no-show. Read-only: nothing here changes.
 */

const H = 3_600_000;
const STATUSES: readonly Status[] = [
  'pending_mentor_approval',
  'confirmed',
  'completed',
  'cancelled',
  'declined',
  'expired',
  'no_show',
  'withdrawn',
];
const SORTS = ['newest_booking', 'oldest_booking', 'waiting_longest', 'starts_soonest'] as const;
type Sort = (typeof SORTS)[number];

// Each id's first 8 characters differ, as real ones do: the table shows only those.
export const mockSessionId = (n: number) =>
  `${(0x3a7c1e00 + n * 0x1f3d).toString(16)}-5e55-4000-8000-${String(n).padStart(12, '0')}`;
/** The first session of the moved chain: not listed, but a search by its id finds the latest. */
export const MOVED_FROM_ID = '9d0b4f21-5e55-4000-8000-100000000001';
export const MOVED_TO_ID = mockSessionId(4);

const party = (
  id: string,
  first: string,
  last: string,
  zone: string,
  email: string,
): WireAdminSessionParty => ({ ...mockParty(id, first, last, zone), email });

const MENTEES: WireAdminSessionParty[] = [
  party('m-amara', 'Amara', 'Okafor', 'Africa/Lagos', 'amara.okafor@example.com'),
  party('m-chiamaka', 'Chiamaka', 'Eze', 'Africa/Lagos', 'chiamaka.eze@example.com'),
  party('m-bolu', 'Bolu', 'Adebayo', 'Europe/London', 'bolu.adebayo@example.com'),
  party('m-zainab', 'Zainab', 'Musa', 'Africa/Lagos', 'zainab.musa@example.com'),
  party('m-kemi', 'Kemi', 'Ojo', 'America/Toronto', 'kemi.ojo@example.com'),
  party('m-efua', 'Efua', 'Asante', 'Africa/Accra', 'efua.asante@example.com'),
  // Deleted their account: no name, no email, the session still happened.
  {
    ...mockParty('m-gone', '', '', 'Africa/Lagos'),
    deleted: true,
    first_name: null,
    last_name: null,
    timezone: null,
    email: null,
  },
];
const MENTORS: WireAdminSessionParty[] = [
  party(
    '7f9c1a52-0000-4000-8000-000000000001',
    'Tunde',
    'Bakare',
    'Europe/London',
    'tunde@example.com',
  ),
  party('7f9c1a52-0000-4000-8000-000000000002', 'Ada', 'Nwosu', 'Africa/Lagos', 'ada@example.com'),
  party(
    '7f9c1a52-0000-4000-8000-000000000003',
    'Kwame',
    'Mensah',
    'America/New_York',
    'kwame@example.com',
  ),
  party(
    '7f9c1a52-0000-4000-8000-000000000004',
    'Mariam',
    'Bello',
    'Asia/Dubai',
    'mariam@example.com',
  ),
];
const TYPES = [
  { id: 'st-1', name: '1:1 mentorship session' },
  { id: 'st-2', name: 'School shortlist review' },
  { id: 'st-3', name: 'SOP review' },
  { id: 'st-4', name: 'Visa interview practice' },
];

/**
 * One session: [status, mentee, mentor, starts (hours from now), booked
 * (hours from now), options]. `approval` false books straight away (no
 * respond-by); `rb` is the respond-by in hours from now.
 */
type Seed = [
  status: Status,
  mentee: number,
  mentor: number,
  starts: number,
  booked: number,
  o?: {
    type?: number | null;
    rb?: number | null;
    by?: WireSessionActor;
    att?: [Attendance, Attendance];
    provider?: S['MeetingProvider'];
    reason?: string;
  },
];
const SEEDS: Seed[] = [
  // Awaiting approval: one about to lapse, one migrated (no respond-by, starts in 90 min), the rest calm.
  ['pending_mentor_approval', 0, 0, 52, -10.5, { rb: 1.5 }],
  ['pending_mentor_approval', 1, 1, 1.5, -30, { rb: null }],
  ['pending_mentor_approval', 2, 2, 70, -2, { rb: 10, type: 2 }],
  // The moved chain's latest: moved by the mentor, back for approval.
  ['pending_mentor_approval', 3, 3, 96, -20, { rb: 4, type: 1 }],
  ['pending_mentor_approval', 4, 1, 120, -1, { rb: 11, type: 3 }],
  // Confirmed: live now, starting within 24 h, later this week, and one ended but not settled.
  ['confirmed', 5, 0, -0.25, -50],
  ['confirmed', 0, 1, 3, -26, { type: 1 }],
  ['confirmed', 1, 2, 20, -40, { provider: 'google_meet' }],
  ['confirmed', 2, 3, 49, -12, { type: 2 }],
  ['confirmed', 3, 0, 130, -6, { type: 3 }],
  ['confirmed', 4, 2, -1.5, -72, { type: 1 }],
  ['confirmed', 6, 1, 30, -48, {}],
  // Completed: every attendance mix.
  ['completed', 0, 0, -24, -120, { att: ['attended', 'attended'] }],
  ['completed', 1, 1, -48, -150, { att: ['left_early', 'attended'], type: 1 }],
  ['completed', 2, 2, -72, -200, { att: ['attended', 'left_early'], type: 2 }],
  ['completed', 3, 3, -96, -240, { att: ['left_early', 'left_early'] }],
  ['completed', 4, 0, -150, -300, { att: ['attended', 'attended'], type: null }],
  ['completed', 5, 1, -200, -340, { att: ['attended', 'attended'], provider: 'google_meet' }],
  ['completed', 6, 2, -260, -400, { att: ['attended', 'attended'], type: 3 }],
  // No-shows: the mentor missed (with a reason), the mentee missed, both missed.
  [
    'no_show',
    0,
    0,
    -30,
    -100,
    { att: ['attended', 'no_show'], reason: 'My power went out and my phone died.' },
  ],
  ['no_show', 1, 2, -55, -130, { att: ['no_show', 'attended'], type: 1 }],
  ['no_show', 2, 3, -80, -170, { att: ['no_show', 'no_show'], type: 2 }],
  ['no_show', 4, 1, -110, -190, { att: ['attended', 'no_show'] }],
  // Expired, cancelled by each side, declined, withdrawn.
  ['expired', 0, 1, 40, -60, { rb: -24 }],
  ['expired', 3, 2, -10, -90, { rb: -40, type: 2 }],
  ['expired', 5, 3, 12, -36, { rb: null, type: 3 }],
  ['cancelled', 1, 0, 60, -80, { by: 'mentee', reason: 'mentee_no_longer_needed' }],
  ['cancelled', 2, 1, -20, -110, { by: 'mentor', reason: 'mentor_unavailable', type: 1 }],
  ['cancelled', 4, 3, 26, -60, { by: 'admin', reason: 'admin_action', type: null }],
  ['cancelled', 6, 2, -300, -500, { by: 'system', reason: 'account_deleted' }],
  ['cancelled', 5, 0, 80, -30, { type: 2 }],
  ['declined', 0, 2, 30, -48, { rb: -36, reason: 'mentor_unavailable' }],
  ['declined', 3, 1, 90, -20, { rb: -10, type: 3 }],
  ['declined', 4, 0, -40, -140, { rb: -120, type: 1 }],
  ['withdrawn', 1, 3, 70, -15, { rb: -5, reason: 'mentee_no_longer_needed' }],
  ['withdrawn', 2, 0, 15, -9, { rb: 3, type: 2 }],
  ['withdrawn', 5, 1, -60, -160, { rb: -150 }],
  // Two more of the busiest, so the list pages and its sorts differ.
  ['completed', 0, 3, -320, -480, { att: ['attended', 'attended'], type: 2 }],
  ['confirmed', 2, 1, 200, -3, { type: 3 }],
  ['completed', 3, 2, -400, -560, { att: ['attended', 'attended'], type: 1 }],
];

const iso = (now: number, hours: number) => new Date(now + hours * H).toISOString();
const DURATION = 45;

function rowOf(seed: Seed, n: number, now: number): WireAdminSessionRow {
  const [status, mi, ti, starts, booked, o = {}] = seed;
  const att = o.att ?? ['pending', 'pending'];
  const id = mockSessionId(n);
  const typeIndex = o.type === undefined ? 0 : o.type;
  const startsAt = iso(now, starts);
  // A request (or a decision on one) has a respond-by; a straight booking has none.
  const rb =
    o.rb === undefined
      ? status === 'pending_mentor_approval'
        ? iso(now, 12)
        : null
      : o.rb === null
        ? null
        : iso(now, o.rb);
  return {
    id,
    status,
    session_type: typeIndex === null ? null : TYPES[typeIndex]!,
    mentee: { ...MENTEES[mi]!, attendance_status: att[0] },
    mentor: { ...MENTORS[ti]!, attendance_status: att[1] },
    starts_at: startsAt,
    ends_at: iso(now, starts + DURATION / 60),
    duration_minutes: DURATION,
    requested_at: iso(now, booked),
    respond_by: rb,
    meeting_provider: o.provider ?? 'daily',
    rescheduled_from_session_id: id === MOVED_TO_ID ? MOVED_FROM_ID : null,
    cancelled_by: status === 'cancelled' ? (o.by ?? null) : null,
  };
}

/** Every listed session, timed from `now` (the server's start by default). */
export function mockSessionRows(now = ANCHOR): WireAdminSessionRow[] {
  return SEEDS.map((s, i) => rowOf(s, i + 1, now.getTime()));
}

/** Fixed when the server starts, so polls see one day moving rather than a moving target. */
const ANCHOR = (() => {
  const d = new Date();
  d.setUTCSeconds(0, 0);
  return d;
})();

const deadline = (r: WireAdminSessionRow) => r.respond_by ?? r.starts_at;
const ORDER: Record<Sort, (a: WireAdminSessionRow, b: WireAdminSessionRow) => number> = {
  newest_booking: (a, b) => b.requested_at.localeCompare(a.requested_at),
  oldest_booking: (a, b) => a.requested_at.localeCompare(b.requested_at),
  waiting_longest: (a, b) => deadline(a).localeCompare(deadline(b)),
  starts_soonest: (a, b) => a.starts_at.localeCompare(b.starts_at),
};

/** An instant with an offset ("Z" or "+01:00"), as the API requires of the dates. */
const WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

type Search = { q: string | null; dateFrom: string | null; dateTo: string | null };
const readSearch = (p: URLSearchParams): Search => ({
  q: p.get('q')?.trim() || null,
  dateFrom: p.get('date_from'),
  dateTo: p.get('date_to'),
});

/** The rows q and the dates find, or null for the API's 422. */
function searched(p: URLSearchParams, now: Date): WireAdminSessionRow[] | null {
  const { q, dateFrom, dateTo } = readSearch(p);
  for (const d of [dateFrom, dateTo]) if (d !== null && !WITH_OFFSET.test(d)) return null;
  const from = dateFrom ? Date.parse(dateFrom) : null;
  const to = dateTo ? Date.parse(dateTo) : null;
  if (from !== null && to !== null && to < from) return null;
  const needle = q?.toLowerCase() ?? '';
  return mockSessionRows(now).filter((r) => {
    const at = Date.parse(r.starts_at);
    if ((from !== null && at < from) || (to !== null && at > to)) return false;
    if (!q) return true;
    // A whole id finds exactly that session's chain, as its latest.
    if (isUuid(q)) return r.id === needle || (needle === MOVED_FROM_ID && r.id === MOVED_TO_ID);
    return [r.mentee, r.mentor].some((x) =>
      [`${x.first_name ?? ''} ${x.last_name ?? ''}`, x.email ?? ''].some((t) =>
        t.toLowerCase().includes(needle),
      ),
    );
  });
}

export function mockSessionsSummary(
  p: URLSearchParams,
  now = ANCHOR,
): WireAdminSessionsSummary | null {
  const rows = searched(p, now);
  if (!rows) return null;
  const t = now.getTime();
  const counts = Object.fromEntries(
    STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length]),
  ) as WireAdminSessionsSummary['counts'];
  return {
    counts,
    total: rows.length,
    respond_soon: rows.filter(
      (r) => r.status === 'pending_mentor_approval' && Date.parse(deadline(r)) - t <= 2 * H,
    ).length,
    starting_soon: rows.filter((r) => {
      const ahead = Date.parse(r.starts_at) - t;
      return r.status === 'confirmed' && ahead >= 0 && ahead <= 24 * H;
    }).length,
  };
}

export function mockSessionsPage(p: URLSearchParams, now = ANCHOR): WireAdminSessionsPage | null {
  const rows = searched(p, now);
  const status = p.get('status');
  const sort = (p.get('sort') ?? 'newest_booking') as Sort;
  const limit = p.get('limit') === null ? 10 : Number(p.get('limit'));
  if (!rows || !SORTS.includes(sort) || !Number.isInteger(limit) || limit < 1 || limit > 50)
    return null;
  if (status !== null && !STATUSES.includes(status as Status)) return null;
  const list = rows
    .filter((r) => status === null || r.status === status)
    .sort((a, b) => ORDER[sort](a, b) || a.id.localeCompare(b.id));
  return offsetPage(list, limit, p.get('cursor'), sort);
}

const ev = (
  e: Pick<WireAdminSessionEvent, 'kind' | 'actor' | 'at'> & Partial<WireAdminSessionEvent>,
): WireAdminSessionEvent => ({
  reason_code: null,
  reason_text: null,
  from_starts_at: null,
  to_starts_at: null,
  previous_session_id: null,
  next_session_id: null,
  ...e,
});
const later = (at: string, hours: number) => new Date(Date.parse(at) + hours * H).toISOString();

/** Whether the room has the party now: a confirmed Daily session under way, and only the mentee. */
const liveIn = (r: WireAdminSessionRow, side: 'mentee' | 'mentor', now: number) =>
  side === 'mentee' &&
  r.status === 'confirmed' &&
  r.meeting_provider === 'daily' &&
  Date.parse(r.starts_at) <= now &&
  now < Date.parse(r.ends_at);

/** How one party used the room, from their settled attendance (or the room, while live). */
function participantOf(
  r: WireAdminSessionRow,
  side: 'mentee' | 'mentor',
  now: number,
  note?: string,
): WireAdminSessionParticipant {
  const p = r[side];
  const a = p.attendance_status;
  const live = liveIn(r, side, now);
  const came = a === 'attended' || a === 'left_early';
  const daily = r.meeting_provider === 'daily';
  const minutes = a === 'left_early' ? 14 : r.duration_minutes - 3;
  const join = later(r.starts_at, 0.02);
  return {
    ...p,
    joined_at: came || live ? join : null,
    in_room_at: (came || live) && daily ? join : null,
    in_room: live,
    left_at: came ? later(join, minutes / 60) : null,
    time_in_room_minutes: came && daily ? minutes : null,
    missed_reason:
      !came && note ? { reason: 'technical', note, created_at: later(r.ends_at, 18) } : null,
  };
}

/** What the mentee wrote when booking, on requests (they carry a message too). */
const ANSWERS: S['SessionAnswerRead'][] = [
  {
    question_id: 'q1',
    question_text: 'What would you like to talk about?',
    question_type: 'free_text',
    retired: false,
    answered: true,
    required: true,
    text: 'Which of my two offers fits a career in public health.',
    options: [],
    file: null,
  },
  {
    question_id: 'q2',
    question_text: 'Which area do you want help with?',
    question_type: 'multi_choice',
    retired: false,
    answered: true,
    required: false,
    text: null,
    options: [{ id: 'o1', text: 'School selection' }],
    file: null,
  },
];

function eventsOf(r: WireAdminSessionRow, seed: Seed, now: number): WireAdminSessionEvent[] {
  const o = seed[5] ?? {};
  const askedFor = r.respond_by !== null || r.status === 'pending_mentor_approval';
  // A move starts the new session: one `moved` event, no request of its own.
  // The chain's whole story: the first session's request and accept, then one `moved`.
  const out: WireAdminSessionEvent[] =
    r.id === MOVED_TO_ID
      ? [
          ev({ kind: 'requested', actor: 'mentee', at: later(r.requested_at, -48) }),
          ev({ kind: 'accepted', actor: 'mentor', at: later(r.requested_at, -42) }),
          ev({
            kind: 'moved',
            actor: 'mentor',
            at: r.requested_at,
            reason_code: 'scheduling_conflict',
            from_starts_at: later(r.starts_at, -24),
            to_starts_at: r.starts_at,
            previous_session_id: MOVED_FROM_ID,
            next_session_id: r.id,
          }),
        ]
      : [
          askedFor
            ? ev({ kind: 'requested', actor: 'mentee', at: r.requested_at })
            : ev({ kind: 'confirmed', actor: 'system', at: r.requested_at }),
        ];
  const answered = later(r.requested_at, 5.5);
  const code = (o.reason ?? null) as S['SessionReasonCode'] | null;
  switch (r.status) {
    case 'declined':
      out.push(ev({ kind: 'declined', actor: 'mentor', at: answered, reason_code: code }));
      break;
    case 'expired':
      out.push(ev({ kind: 'expired', actor: 'system', at: r.respond_by ?? r.starts_at }));
      break;
    case 'withdrawn':
      out.push(
        ev({ kind: 'withdrawn', actor: 'mentee', at: later(r.requested_at, 2), reason_code: code }),
      );
      break;
    case 'cancelled':
      out.push(
        ev({
          kind: 'cancelled',
          actor: r.cancelled_by ?? 'system',
          at: later(r.requested_at, 8),
          reason_code: code,
        }),
      );
      break;
    case 'completed':
    case 'no_show': {
      if (askedFor) out.push(ev({ kind: 'accepted', actor: 'mentor', at: answered }));
      const sides = [
        ['mentee', r.mentee.attendance_status],
        ['mentor', r.mentor.attendance_status],
      ] as const;
      for (const [actor, a] of sides)
        if (a === 'attended' || a === 'left_early')
          out.push(ev({ kind: 'joined', actor, at: later(r.starts_at, 0.02) }));
      const settled = later(r.ends_at, 0.5);
      out.push(
        r.status === 'completed'
          ? ev({ kind: 'settled_completed', actor: 'system', at: settled })
          : ev({
              kind: 'settled_no_show',
              actor: 'system',
              at: settled,
              reason_code:
                r.mentor.attendance_status === 'no_show' ? 'mentor_no_show' : 'mentee_no_show',
            }),
      );
      if (o.reason)
        out.push(
          ev({
            kind: 'missed_reason_given',
            actor: 'mentor',
            at: later(r.ends_at, 18),
            reason_code: 'technical',
            reason_text: o.reason,
          }),
        );
      break;
    }
    case 'confirmed':
      if (askedFor) out.push(ev({ kind: 'accepted', actor: 'mentor', at: answered }));
      if (liveIn(r, 'mentee', now))
        out.push(ev({ kind: 'joined', actor: 'mentee', at: later(r.starts_at, 0.02) }));
      break;
    default:
      break;
  }
  return out;
}

/**
 * The drawer's read; an older id in a move chain reads the chain's latest
 * session (backend #851). Null (404) for any other id.
 */
export function mockSessionDetail(id: string, now = ANCHOR): WireAdminSessionDetail | null {
  const latest = id === MOVED_FROM_ID ? MOVED_TO_ID : id;
  const i = mockSessionRows(now).findIndex((r) => r.id === latest);
  if (i < 0) return null;
  const seed = SEEDS[i]!;
  const r = rowOf(seed, i + 1, now.getTime());
  const reason = seed[5]?.reason;
  const mentee = participantOf(r, 'mentee', now.getTime());
  const mentor = participantOf(r, 'mentor', now.getTime(), reason);
  const both = r.status === 'completed' && r.meeting_provider === 'daily';
  return {
    ...r,
    topic: i % 3 === 0 ? 'Choosing between three UK schools' : null,
    booking_message: r.respond_by ? 'I have offers from two schools and need help choosing.' : null,
    measured_minutes: both
      ? Math.min(mentee.time_in_room_minutes ?? 0, mentor.time_in_room_minutes ?? 0)
      : null,
    mentee,
    mentor,
    answers: r.respond_by ? ANSWERS : [],
    events: eventsOf(r, seed, now.getTime()).sort((a, b) => a.at.localeCompare(b.at)),
  };
}
