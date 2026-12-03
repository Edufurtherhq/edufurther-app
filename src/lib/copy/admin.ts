/**
 * The admin app (Admin PRD; Admin.dc.html). Shared by Mentors, Credits, Emails and Thank-you videos:
 * the page headers, the bulk bar and the failed-action toast. Reviewed against the
 * ux-writer rules.
 */

export const ADMIN_PAGES = {
  mentors: {
    title: 'Mentors',
    subtitle: 'Review applications and look after approved mentors.',
  },
  credits: {
    title: 'Credits',
    // v1 shows the rules read-only (founder, 2026-10-26; PRD Q7).
    subtitle: 'Add session credits for a mentee, see every change and check the monthly rules.',
  },
  emails: {
    title: 'Emails',
    subtitle:
      'Change what each email says without a release. Changes reach people on the next send.',
  },
  thankYou: {
    title: 'Thank-you videos',
    subtitle: 'Watch each video before a mentor sees it. Only approved videos are shared.',
  },
} as const;

/** "1 day", "3 days": singular at exactly one. */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** An admin list's bulk bar, once any row is checked (Admin.dc.html `bulkOn`). */
export const ADMIN_BULK = {
  region: 'Bulk actions',
  selected: (n: number) => `${n} selected`,
  clear: 'Clear',
} as const;

/** Any admin action the API refused or that never arrived: nothing changed. */
export const ADMIN_ACTION_FAILED = 'That didn’t go through. Nothing changed, try again.';
