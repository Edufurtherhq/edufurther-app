import { plural } from './common';

/**
 * Bookings copy (`/bookings`): Mentor Bookings.dc.html at its saved defaults,
 * with the PRD Mentor Bookings changes (Oct 25). Reviewed with
 * edufurther-ux-writer; no em dashes. The outcome tags live in `outcomeTag`
 * (lib/utils/bookings), because they are decided from the booking.
 */
export const BOOKINGS_COPY = {
  /** Above the Pending list, when every request is the viewer's to answer. */
  pendingIntroMentor:
    'These mentees asked for a time. Accept to confirm it, or decline so they can pick another.',
  /** Above the Pending list, when every request is one the viewer sent. */
  pendingIntroMentee: 'Requests you sent that your mentor hasn’t confirmed yet.',
  /** On a request that would clash with a confirmed session if accepted. */
  overlap: (time: string, first: string) => `Overlaps your ${time} session with ${first}`,
  /** The panel's answers toggle. */
  showAllAnswers: (n: number) => `Show all ${n} answers`,
  showLess: 'Show less',
  /** Under the mentor's empty Upcoming state; the link opens Calendar. */
  moreSessions: { lead: 'Want more sessions?', link: 'Update your availability' },
};

/** When the next session starts, in the card's words (`nextSessionWhen`). */
export const SESSION_WHEN_COPY = {
  startsInMin: (n: number) => `Starts in ${n} min`,
  startsInHours: (n: number) => `Starts in ${n} h`,
  tomorrow: 'Tomorrow',
  inDays: (n: number) => `In ${n} days`,
} as const;

/** The line under the other person's name in the details panel (`attendanceLine`, `partyLine`). */
export const PARTY_COPY = {
  mentor: 'Mentor',
  mentee: 'Mentee',
  /** "Attendance rate: 92%", with " (12 sessions)" when there is a count. */
  attendance: (rate: number, count: string) => `Attendance rate: ${rate}%${count}`,
  over: (n: number) => ` (${plural(n, 'session')})`,
  /** "BSc Student at FUTA". */
  degreeAt: (degree: string, institution: string) => `${degree} at ${institution}`,
} as const;

/**
 * The mentee is new to EduFurther: no finished session anywhere, so no rate
 * (the backend asks clients to say "New mentee" here).
 */
export const NEW_MENTEE = 'New mentee';

/** What a person is called once their account is gone, or when it has no name at all (every role and screen). */
export const DELETED_NAME = 'Deleted user';

/**
 * A session's status in one word, for members and admins alike (`outcomeTag`,
 * `panelStatus`, the admin session tracker). Who-named words ("Missed by
 * Amara", "Canceled by you") are built from these in lib/utils/bookings.
 */
export const STATUS_WORDS = {
  confirmed: 'Upcoming',
  completed: 'Completed',
  cancelled: 'Canceled',
  declined: 'Declined',
  expired: 'Expired',
  withdrawn: 'Withdrawn',
} as const;
