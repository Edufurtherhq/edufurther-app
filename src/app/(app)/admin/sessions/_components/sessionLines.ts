import type { TagTone } from '@/components/atoms/Tag/Tag';
import type {
  AdminSessionPerson,
  AdminSessionRow,
  AttendanceStatus,
  SessionStatus,
} from '@/lib/api/data/adminSessions';
import { SESSION_STATUS_LABELS, SESSION_TABLE as T } from '@/lib/copy/adminSessions';
import { STATUS_WORDS } from '@/lib/copy/bookings';
import {
  RESPOND_SOON_MIN,
  canceledBy,
  isLapsed,
  nextSessionWhen,
  respondDeadline,
  statusTagTone,
} from '@/lib/utils/bookings';
import { dayLabel, formatTime, formatDuration } from '@/lib/utils/format';
import { zoneAbbr } from '@/lib/utils/timezones';

/** The tiles' order. */
export const SESSION_STATUSES: readonly SessionStatus[] = [
  'pending',
  'confirmed',
  'completed',
  'noShow',
  'expired',
  'cancelled',
  'declined',
  'withdrawn',
];

/**
 * The status as shown: a request past its respond-by reads Expired before the
 * server flips it, as members see it (`isLapsed`). Tile counts stay the server's.
 */
export const shownStatus = (
  r: Pick<AdminSessionRow, 'status' | 'respondBy' | 'startsAt'>,
  now: Date,
): SessionStatus => (isLapsed(r, now) ? 'expired' : r.status);

export const statusTag = (
  r: Pick<AdminSessionRow, 'status' | 'respondBy' | 'startsAt'>,
  now: Date,
): { text: string; tone: TagTone } => {
  const s = shownStatus(r, now);
  return { text: SESSION_STATUS_LABELS[s], tone: statusTagTone(s) };
};

/** A text cell's colour, as the admin table's tone classes name them. */
export type LineTone = 'danger' | 'warning' | 'success' | 'pending' | null;

/** The first 8 characters of the UUID: enough to tell rows apart at a glance. Search needs the whole ID (copy it from the drawer). */
export const shortId = (id: string) => id.slice(0, 8);

/** The session type's name, or the words for a deleted one (drawn muted). */
export const sessionTitle = (r: Pick<AdminSessionRow, 'typeName'>) => ({
  text: r.typeName ?? T.typeRemoved,
  removed: r.typeName === null,
});

/** Minutes from one instant to another; negative when `to` is earlier. */
export const minutesBetween = (from: string | Date, to: string | Date) =>
  (new Date(to).getTime() - new Date(from).getTime()) / 60_000;

/** "Tue, Dec 15, 4:00 pm" in the admin's zone. */
export const whenText = (iso: string, zone: string) =>
  `${dayLabel(iso, zone)}, ${formatTime(iso, zone)}`;

/** "WAT" for this zone at that instant. */
export const zoneAt = (zone: string, iso: string) => zoneAbbr(zone, new Date(iso));

export const lastHead = (filter: SessionStatus | null) => T.lastHead[filter ?? 'all'];

const came = (a: AttendanceStatus) => a === 'attended' || a === 'leftEarly';

/** "Both came", "Mentor missed": the outcome from both attendances. */
export function whoCame(
  mentee: Pick<AdminSessionPerson, 'attendance'>,
  mentor: Pick<AdminSessionPerson, 'attendance'>,
): { text: string; tone: LineTone } {
  const a = mentee.attendance;
  const b = mentor.attendance;
  if (came(a) && came(b)) {
    if (a === 'leftEarly' && b === 'leftEarly') return { text: T.bothLeftEarly, tone: 'warning' };
    if (a === 'leftEarly') return { text: T.leftEarly('Mentee'), tone: 'warning' };
    if (b === 'leftEarly') return { text: T.leftEarly('Mentor'), tone: 'warning' };
    return { text: T.bothCame, tone: 'success' };
  }
  if (a === 'noShow' && b === 'noShow') return { text: T.missed('Both'), tone: 'danger' };
  if (b === 'noShow') return { text: T.missed('Mentor'), tone: 'danger' };
  if (a === 'noShow') return { text: T.missed('Mentee'), tone: 'danger' };
  return { text: T.notRecorded, tone: 'pending' };
}

/**
 * The last column's cell for a row, by the row's own status. `now` is
 * injected for tests; `zone` counts "In 2 days" in the admin's calendar days.
 */
export function lastCell(
  r: AdminSessionRow,
  now: Date,
  zone: string,
): { text: string; tone: LineTone } {
  switch (shownStatus(r, now)) {
    case 'pending': {
      // The server's respond_soon rule: respond_by, else the start (a migrated request).
      const soon = minutesBetween(now, respondDeadline(r)) <= RESPOND_SOON_MIN;
      return {
        text: formatDuration(minutesBetween(r.requestedAt, now) * 60),
        tone: soon ? 'warning' : null,
      };
    }
    case 'confirmed':
      // The members' own countdown ("Starts in 3 h", "In 2 days", "Live now").
      if (now < new Date(r.endsAt))
        return { text: nextSessionWhen(r, now, zone).label, tone: null };
      return { text: T.notSettled, tone: 'pending' };
    case 'completed':
    case 'noShow':
      return whoCame(r.mentee, r.mentor);
    case 'cancelled': {
      const by = r.cancelledBy;
      return {
        text: by && by !== 'system' ? canceledBy(by) : STATUS_WORDS.cancelled,
        tone: 'pending',
      };
    }
    default:
      return { text: T.neverBooked, tone: 'pending' };
  }
}
