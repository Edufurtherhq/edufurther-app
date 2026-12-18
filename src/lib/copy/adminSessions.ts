/**
 * Admin Sessions, the session tracker (Option B). Every word its tiles, table
 * and drawer show. Reviewed against the ux-writer rules (plain words, sentence
 * case, no em dashes).
 */
import type { AttendanceStatus, SessionActor, SessionStatus } from '@/lib/api/data/adminSessions';
import { RESPOND_SOON_MIN } from '@/lib/utils/bookings';
import { STATUS_WORDS } from './bookings';

export const SESSIONS_PAGE = {
  title: 'Sessions',
  subtitle: 'Every booked session, its status, and what the mentor and mentee did.',
} as const;

/**
 * The members' words where they have one; the two admin-only ones are a
 * request no one has answered and a miss not yet pinned on anyone (members
 * read "Missed by …", in their own voice).
 */
export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  ...STATUS_WORDS,
  pending: 'Awaiting approval',
  noShow: 'No-show',
};

export const SESSION_TILES = {
  group: 'Filter sessions by status',
  loading: 'Loading session counts',
  /** The tile's name; aria-pressed says whether it filters the list. */
  aria: (label: string, count: number, note?: string) =>
    `${label}: ${count}${note ? `. ${note}` : ''}`,
  expireSoon: (n: number) => `${n} expire within ${RESPOND_SOON_MIN / 60} h`,
  today: (n: number) => `${n} today`,
} as const;

export const SESSION_TABLE = {
  label: 'Sessions',
  loading: 'Loading sessions',
  heads: { session: 'Session', mentee: 'Mentee', mentor: 'Mentor', when: 'When', status: 'Status' },
  /** The last column's header follows the status filter. */
  lastHead: {
    all: 'Details',
    pending: 'Waiting',
    confirmed: 'Starts',
    completed: 'Who came',
    noShow: 'Who came',
    expired: 'Details',
    cancelled: 'Details',
    declined: 'Details',
    withdrawn: 'Details',
  } satisfies Record<SessionStatus | 'all', string>,
  typeRemoved: 'Session type removed',
  open: (title: string, mentee: string, mentor: string) =>
    `Open ${title}, ${mentee} with ${mentor}`,
  pair: (mentee: string, mentor: string) => `${mentee} with ${mentor}`,
  notSettled: 'Ended, not settled',
  bothCame: 'Both came',
  bothLeftEarly: 'Both left early',
  leftEarly: (who: 'Mentee' | 'Mentor') => `${who} left early`,
  missed: (who: 'Mentee' | 'Mentor' | 'Both') => `${who} missed`,
  notRecorded: 'Not recorded',
  neverBooked: 'Never booked',
} as const;

/** "Mentee · Attended" under a name in the drawer. */
export const ATTENDANCE_WORDS: Record<AttendanceStatus, string> = {
  attended: 'Attended',
  noShow: 'No-show',
  leftEarly: 'Left early',
  pending: 'Not recorded yet',
};

export const ACTOR_WORDS: Record<SessionActor, string> = {
  mentee: 'Mentee',
  mentor: 'Mentor',
  admin: 'Admin',
  system: 'System',
};

export const SESSION_EVENTS = {
  requested: 'Requested',
  accepted: 'Accepted',
  confirmed: 'Booked straight away',
  declined: STATUS_WORDS.declined,
  moved: 'Moved',
  cancelled: STATUS_WORDS.cancelled,
  withdrawn: 'Withdrew',
  expired: STATUS_WORDS.expired,
  joined: 'Pressed Join',
  settled_completed: 'Settled as completed',
  settled_no_show: 'Settled as no-show',
  missed_reason_given: 'Gave a reason',
  noJoin: 'Didn’t press Join',
  afterRequest: (span: string) => `${span} after the request`,
  from: (when: string) => `From ${when}`,
  stayed: (span: string) => `Stayed ${span}`,
  quoted: (text: string) => `“${text}”`,
} as const;

export const SESSION_DRAWER = {
  timeline: 'What happened',
  people: 'People',
  idLabel: 'Session ID',
  copyId: 'Copy session ID',
  copied: 'Session ID copied',
  /** "Tue, Dec 15, 4:00 to 4:45 pm WAT". */
  when: (day: string, span: string, zone: string) => `${day}, ${span} ${zone}`.trim(),
  /** "Mentor’s time 3:00 pm GMT", with their day first when it isn't the admin's. */
  mentorTime: (time: string, zone: string, day?: string) =>
    `Mentor’s time ${day ? `${day}, ` : ''}${time} ${zone}`.trim(),
  together: (span: string) => `Together ${span}`,
  role: (role: 'Mentee' | 'Mentor', attendance: string | null) =>
    attendance ? `${role} · ${attendance}` : role,
  /** One timeline item, read as one line: "Mentor, Accepted, Thu, Dec 10, 2:40 pm, 5.5 h after the request". */
  item: (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(', '),
  loading: 'Loading the session',
  loadFailed: 'We couldn’t load this session',
  loadFailedBody: 'Check your connection and try again.',
  retry: 'Try again',
} as const;
