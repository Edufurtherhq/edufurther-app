/**
 * Admin Sessions, the session tracker (Option B). Every word its tiles, table
 * and drawer show. Reviewed against the ux-writer rules (plain words, sentence
 * case, no em dashes).
 */
import type {
  AttendanceStatus,
  SessionActor,
  SessionReasonCode,
  SessionStatus,
} from '@/lib/api/data/adminSessions';
import { reasonReads } from '@/lib/utils/reasons';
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
  expireSoon: (n: number) => `${n} expire within 2 h`,
  today: (n: number) => `${n} today`,
} as const;

/** "1 h 5 min", "45 min", "2 days 3 h": a span, whole minutes. */
export function spanText(minutes: number): string {
  const m = Math.max(0, Math.floor(minutes));
  if (m < 60) return `${m} min`;
  if (m < 1440) {
    const h = Math.floor(m / 60);
    const rest = m % 60;
    return rest ? `${h} h ${rest} min` : `${h} h`;
  }
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const days = `${d} ${d === 1 ? 'day' : 'days'}`;
  return h ? `${days} ${h} h` : days;
}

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

/**
 * The codes only the system or an admin sets. The ones a person picks read as
 * the other party reads them (`reasonReads`), so one reason has one wording.
 */
const SYSTEM_REASONS: Partial<Record<SessionReasonCode, string>> = {
  mentor_no_show: 'The mentor didn’t come.',
  mentee_no_show: 'The mentee didn’t come.',
  expired_no_response: 'No reply in time.',
  rescheduled: 'Moved to a new time.',
  admin_action: 'Changed by an admin.',
  other: 'Another reason.',
};

export function reasonWords(code: SessionReasonCode | null): string | null {
  if (!code) return null;
  return reasonReads(code) ?? SYSTEM_REASONS[code] ?? null;
}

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
  when: (day: string, from: string, to: string, zone: string) =>
    `${day}, ${from} to ${to} ${zone}`.trim(),
  mentorTime: (time: string, zone: string) => `Mentor’s time ${time} ${zone}`.trim(),
  together: (span: string) => `Together ${span}`,
  role: (role: 'Mentee' | 'Mentor', attendance: string | null) =>
    attendance ? `${role} · ${attendance}` : role,
  /** One timeline item, read as one line: "Mentor, Accepted, Thu, Dec 10, 2:40 pm, 5 h 28 min after the request". */
  item: (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(', '),
  loading: 'Loading the session',
  loadFailed: 'We couldn’t load this session',
  loadFailedBody: 'Check your connection and try again.',
  retry: 'Try again',
} as const;
