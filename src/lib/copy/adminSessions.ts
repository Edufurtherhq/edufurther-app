/**
 * Admin Sessions, the session tracker (Option B). Every word its tiles, table
 * and drawer show. Reviewed against the ux-writer rules (plain words, sentence
 * case, no em dashes).
 */
import type {
  AttendanceStatus,
  SessionActor,
  SessionSort,
  SessionStatus,
} from '@/lib/api/data/adminSessions';
import { RESPOND_SOON_MIN } from '@/lib/utils/bookings';
import { plural } from './common';
import { STATUS_WORDS } from './bookings';
import { CHECK_CONNECTION } from './common';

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
  /** The server's starting_soon: confirmed and starting within 24 hours. */
  startingSoon: (n: number) => `${n} start within 24 h`,
} as const;

/** The filter row: search, the session's date and the sort. */
export const SESSION_FILTERS = {
  group: 'Search, filter and sort sessions',
  search: { label: 'Search', placeholder: 'Name, email or session ID' },
  date: {
    label: 'Session date',
    options: {
      all: 'Any time',
      today: 'Today',
      next7: 'Next 7 days',
      last7: 'Last 7 days',
      last30: 'Last 30 days',
    },
  },
  sort: {
    label: 'Sort',
    options: {
      newest_booking: 'Newest booking',
      oldest_booking: 'Oldest booking',
      waiting_longest: 'Waiting longest',
      starts_soonest: 'Starts soonest',
    } satisfies Record<SessionSort, string>,
  },
  count: (shown: number, total: number) =>
    shown >= total ? plural(total, 'session') : `Showing ${shown} of ${total}`,
  clear: 'Clear filters',
} as const;

export const SESSION_STATES = {
  empty: { title: 'No sessions yet', body: 'Sessions show up here once a mentee books one.' },
  noMatch: {
    title: 'No sessions match these filters',
    body: 'Change or clear the filters to see more.',
  },
  noId: {
    title: 'No session has this ID',
    body: 'Check the ID, or search by a name or email instead.',
  },
  error: {
    title: 'We couldn’t load sessions',
    body: CHECK_CONNECTION,
    retry: 'Try again',
  },
  moreFailed: 'We couldn’t load more sessions.',
  linkFailed: 'We couldn’t open that session. Find it in the list.',
  linkMissing: 'No session has that ID. Find it in the list.',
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
  moved_to_meet: 'Moved to Google Meet',
  settled_completed: 'Settled as completed',
  settled_no_show: 'Settled as no-show',
  missed_reason_given: 'Gave a reason',
  noJoin: 'Didn’t press Join',
  afterRequest: (span: string) => `${span} after the request`,
  from: (when: string) => `From ${when}`,
  stayed: (span: string) => `Stayed ${span}`,
  /** On their Join while the room still has them, before a stay is finished. */
  inRoomNow: 'In the room now',
  quoted: (text: string) => `“${text}”`,
} as const;

export const SESSION_DRAWER = {
  timeline: 'What happened',
  answers: 'Booking answers',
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
  loadFailedBody: CHECK_CONNECTION,
  retry: 'Try again',
  missing: 'No session has this ID',
  missingBody: 'It may have been removed. Search the list for it instead.',
} as const;
