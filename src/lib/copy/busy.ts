/**
 * Busy and back (PRD Calendar; Calendar v2): the lines that name a return
 * date. Each takes the date already written short ("Thu, Oct 8"); the rules
 * that pick a line live in lib/utils/calendar.
 */
export const BUSY_COPY = {
  /** The line under the dates. Reminders go out before the day, so it says "before". */
  remindBefore: (day: string) => `We’ll remind you before ${day}.`,
  noReturn: 'You’ll stay busy until you switch yourself back.',
  /** Calendar v2 `busyBody`. */
  bodyPassed: (day: string) =>
    `Mentees can’t find or book you right now. Your return date, ${day}, has passed. Switch back when you’re ready. Sessions you already have stay booked.`,
  bodyUntil: (day: string) =>
    `Mentees can’t find or book you right now. We’ll remind you before ${day}. Sessions you already have stay booked.`,
  bodyOpen:
    'Mentees can’t find or book you right now. Sessions you already have stay booked. Switch back whenever you’re ready.',
  /** The busy pill's hint (Calendar v2 `status.hint`). */
  hintNone: 'No return date',
  hintPassed: 'Return date passed',
  hintOn: (day: string) => `Reminder ${day}`,
  /** Calendar v2 `doneBody`. */
  doneUntil: (day: string) => `You’re set as busy. We’ll remind you before ${day}.`,
  doneOpen: 'You’re set as busy until you switch yourself back to available.',
} as const;
