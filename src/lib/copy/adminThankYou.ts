/**
 * Admin Thank-you videos (decision 372; Admin Thank-you videos.dc.html).
 * Words from the design's markup and script; reviewed against the ux-writer
 * rules. The page header is ADMIN_PAGES.thankYou (copy/admin).
 */
import type {
  RemindResult,
  RemindSkipReason,
  ThankYouStatus,
  ThankYouTab,
} from '@/lib/api/data/adminThankYou';
import { THANK_YOU_GIFT_CREDITS } from '@/lib/config/adminThankYou';
import { plural } from './admin';
import { CONFIRM_COPY } from './adminCredits';

const people = (n: number) => plural(n, 'mentee');

/** The line tabs, in the design's order (no counts: owner). */
export const THANK_YOU_TABS: { value: ThankYouTab; label: string }[] = [
  { value: 'review', label: 'To review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'waiting', label: 'Waiting for video' },
  { value: 'deleted', label: 'Deleted' },
  { value: 'all', label: 'All' },
];
export const THANK_YOU_TABS_LABEL = 'Video lists';

/** The status pill (design `STAT`). */
export const THANK_YOU_STATUS: Record<ThankYouStatus, string> = {
  uploaded: 'To review',
  approved: 'Approved',
  rejected: 'Rejected',
  withdrawn: 'Deleted',
  invited: 'Waiting',
};

export const THANK_YOU_TABLE = {
  label: 'Thank-you videos',
  loading: 'Loading videos',
  columns: {
    mentee: 'Mentee',
    mentor: 'Mentor',
    video: 'Video',
    status: 'Status',
    /** The Waiting tab's third column (design `col3`). */
    lastReminder: 'Last reminder',
  },
  /** "0:48 · sent Dec 2"; "Sent Dec 2" with no length. */
  video: (length: string | null, sent: string) =>
    length ? `${length} · sent ${sent}` : `Sent ${sent}`,
  /** A waiting invite's line: its last reminder, manual or automatic. */
  reminded: (date: string) => `Reminded ${date}`,
  notReminded: 'No reminder sent',
  /** The phone row's line under the name. */
  narrow: (mentor: string, info: string) => `To ${mentor} · ${info}`,
  open: (mentee: string, mentor: string) => `Review ${mentee}’s video for ${mentor}`,
  /** A person the API sends no name for (a migrated account). */
  noName: 'No name',
  /** A link to one video (the review team's emails) that the API doesn't know: 404. */
  gone: 'We couldn’t find that video. It may have been deleted.',
  /** That link failed another way. */
  openFailed: 'We couldn’t open that video. Try the link again in a moment.',
  remind: 'Send reminder',
  /** Starts with the visible "Send reminder" so voice control matches it (WCAG 2.5.3). */
  remindName: (mentee: string) => `Send reminder to ${mentee}`,
  select: (mentee: string) => `Select ${mentee}`,
  selectAll: 'Select all mentees waiting',
  selectAllApproved: 'Select all approved videos',
  /** The bulk bar's action. */
  remindAll: (n: number) => `Send reminder to ${people(n)}`,
  more: 'Show more',
  moreFailed: 'We couldn’t load more videos.',
  error: {
    title: 'We couldn’t load the videos',
    body: 'Check your connection and try again.',
    retry: 'Try again',
  },
} as const;

/** Each tab's empty state (design `EMPTY`). */
export const THANK_YOU_EMPTY: Record<ThankYouTab, { title: string; body: string }> = {
  review: { title: 'Nothing to review', body: 'New videos show up here as mentees send them.' },
  approved: { title: 'No approved videos yet', body: 'Videos you approve show up here.' },
  rejected: { title: 'No rejected videos', body: 'Videos you reject show up here.' },
  waiting: { title: 'Everyone has sent a video', body: 'Nobody is waiting on a reminder.' },
  deleted: {
    title: 'No deleted videos',
    body: 'Videos deleted at a mentee’s request show up here.',
  },
  all: { title: 'No videos yet', body: 'Videos show up here once the asks go out.' },
};

export const THANK_YOU_REVIEW = {
  title: (mentee: string, mentor: string) => `${mentee} to ${mentor}`,
  subtitle: (status: string, video: string) => `${status} · ${video}`,
  reason: 'Reason: ',
  reasonField: 'Reason (optional, team only)',
  reasonPlaceholder: 'For example: the sound is too quiet',
  remove: 'Delete video',
  reject: 'Reject',
  approve: 'Approve video',
  back: 'Back',
  rejectVideo: 'Reject video',
  player: {
    label: (mentee: string) => `${mentee}’s thank-you video`,
    loading: 'Loading the video',
    failed: 'The video didn’t load.',
    reload: 'Reload video',
  },
  notReviewable: 'Someone else already reviewed this video. The list is now up to date.',
  hostFailed:
    'We couldn’t delete the video from our video host. Nothing has changed. Try again in a moment.',
} as const;

export const THANK_YOU_DELETE = {
  title: 'Delete this video?',
  body: 'Use this when the mentee asks for their video to be removed. It’s deleted from our video host for good and can’t be undone.',
  keep: 'Keep video',
  confirm: 'Delete video',
} as const;

export const THANK_YOU_TOAST = {
  approved: 'Video approved',
  rejected: 'Video rejected',
  deleted: 'Video deleted',
} as const;

/** Why one invite got no reminder, in a sentence (backend #759's reasons). */
export const REMIND_SKIP_WHY: Record<RemindSkipReason, string> = {
  not_found: 'That invite is no longer on the list.',
  not_invited: 'They already sent a video.',
  expired: 'Their link has expired.',
  reminded_recently: 'Reminded in the last day, or an automatic reminder is due soon.',
  opted_out: 'They turned off these emails.',
  no_contact: 'We don’t have an email address for them.',
  send_failed: 'The email didn’t send. Try again in a moment.',
  send_unknown: 'We’re not sure the email went out, so we won’t send another yet.',
};

const be = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The same reasons, counted and short: "2 turned off these emails." */
const SKIP_COUNT: Record<RemindSkipReason, (n: number) => string> = {
  not_found: (n) => `${be(n, 'is', 'are')} no longer on the list.`,
  not_invited: (n) => `${n} already sent a video.`,
  expired: (n) => `${be(n, 'link', 'links')} expired.`,
  reminded_recently: (n) => `${n} reminded recently or due a reminder soon.`,
  opted_out: (n) => `${n} turned off these emails.`,
  no_contact: (n) => `${be(n, 'has', 'have')} no email address.`,
  send_failed: (n) => `${n} didn’t send.`,
  send_unknown: (n) => `${n} may not have gone out.`,
};

/** The reminder's confirm (design `remindOpen`, Modal kind="confirm"). */
export const THANK_YOU_REMIND = {
  /** Named by who will get it; with nobody to send to, it says so. */
  title: (count: number, first: string) =>
    count === 0
      ? 'Nobody to remind'
      : count === 1 && first
        ? `Send a reminder to ${first}?`
        : `Send a reminder to ${people(count)}?`,
  body: 'Anyone who sends a video before this goes out won’t get it.',
  /** Those reminded in the last day, who the server will skip (design `remindSkipText`). */
  skipping: (names: string[]) =>
    `${names.join(', ')} ${names.length === 1 ? 'was' : 'were'} reminded in the last day, so we’ll skip ${names.length === 1 ? 'them' : 'them all'}. Automatic reminders count too.`,
  preview: 'Email preview',
  subject: (mentor: string) => `A thank-you video for ${mentor}?`,
  greeting: (mentee: string) => `Hi ${mentee},`,
  line: (mentor: string) =>
    `There’s still time to send ${mentor} a short thank-you video. It takes about a minute, and you can record it on your phone.`,
  someone: 'there',
  yourMentor: 'your mentor',
  cancel: 'Cancel',
  confirm: (n: number) => `Send to ${people(n)}`,
  nobody: 'Nobody to remind',
  pending: 'Sending…',
  /** Said while the request is out: it can take about a minute. */
  busy: 'Sending can take up to a minute. Keep this page open.',
  /** A long list, in batches: how far it has got. */
  progress: (done: number, total: number) =>
    `Sending… ${done} of ${total} done. This can take a few minutes. Keep this page open.`,
  off: 'Reminders are switched off right now, so nothing was sent.',
  /** No answer, or one we can't read: some may have gone out. */
  unknown:
    'We couldn’t confirm whether the reminders went out. Check the list in a minute before you send again.',
  /** A later batch failed after earlier ones went out. */
  partial: (sent: number) =>
    `Sent to ${people(sent)}. We couldn’t confirm the rest. Check the list before you send again.`,
} as const;

/**
 * The toast after a send: "Reminder sent to 3 mentees. 2 skipped." When every
 * skip has the same reason, it says why; with mixed reasons, the list's
 * "Reminded" dates show who got one.
 */
export function remindOutcome(r: RemindResult): { text: string; tone: 'success' | 'error' } {
  const counts = new Map<RemindSkipReason, number>();
  for (const { reason } of r.skipped) counts.set(reason, (counts.get(reason) ?? 0) + 1);
  // A reason we don't know yet adds nothing rather than "undefined".
  const known = [...counts].filter(([reason]) => reason in SKIP_COUNT);
  const why = counts.size === 1 && known.length === 1 ? ` ${REMIND_SKIP_WHY[known[0]![0]]}` : '';
  if (r.sent.length === 0) {
    const none = r.skipped.length > 1 ? 'No reminders sent.' : 'No reminder sent.';
    if (counts.size <= 1) return { text: `${none}${why}`, tone: 'error' };
    // Mixed: the biggest one or two groups.
    const groups = known
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([reason, n]) => SKIP_COUNT[reason](n));
    return { text: [none, ...groups].join(' '), tone: 'error' };
  }
  const sent = `Reminder sent to ${people(r.sent.length)}`;
  if (r.skipped.length === 0) return { text: sent, tone: 'success' };
  return { text: `${sent}. ${r.skipped.length} skipped.${why}`, tone: 'success' };
}

const gift = plural(THANK_YOU_GIFT_CREDITS, 'credit');

/** Saved as each grant's note, so the Credits history reads "Added by admin · Thank-you video". */
export const THANK_YOU_GIFT_NOTE = 'Thank-you video';

/** Credits for the mentees of approved videos (owner, 2026-12-05): a row's button or the bulk bar. */
export const THANK_YOU_GIFT = {
  give: `Give ${gift}`,
  /** Starts with the visible "Give 3 credits" so voice control matches it (WCAG 2.5.3). */
  giveName: (mentee: string) => `Give ${gift} to ${mentee}`,
  /** The bulk bar's action. */
  giveAll: (n: number) => `Give ${gift} to ${people(n)}`,
  /** Why a row's button is off. */
  noAccount: 'Their account was deleted, so there’s nobody to give credits to.',
  /** Why the bulk bar's action is off: every row checked has a deleted account. */
  noAccounts: 'Their accounts were deleted, so there’s nobody to give credits to.',
  /** Why Give is off after an unsure gift, until the list has checked again. */
  checking: 'We’re checking whether the last gift went through. Try again in a minute.',
  tooMany: (max: number) =>
    `You can give to up to ${max} mentees at a time. Clear some and try again.`,
  title: (count: number, first: string) =>
    count === 0
      ? 'Nobody to give credits to'
      : count === 1 && first
        ? `Give ${gift} to ${first}?`
        : `Give ${gift} to ${people(count)}?`,
  /** The Credits page's words: added credits reset with the rest on the 1st. */
  body: (resetsOn: string) => CONFIRM_COPY.body(THANK_YOU_GIFT_CREDITS, resetsOn),
  /** Picked rows whose account was deleted. */
  skipping: (names: string[]) =>
    `Skipping ${names.length}: ${names.length === 1 ? 'their account was' : 'their accounts were'} deleted.`,
  cancel: CONFIRM_COPY.keep,
  confirm: (n: number) => `Give to ${people(n)}`,
  nobody: 'Nobody to give to',
  pending: 'Giving…',
  /** Every account picked is gone (the grant found none): nothing was given. */
  none: 'We couldn’t find any of their accounts, so no credits were given.',
  /** No answer, a 5xx or 409: some may have landed, so Give stays off for now. */
  unknown:
    'We couldn’t confirm the credits went through. We’re checking the list. Look at their credit history in a minute before you give again.',
} as const;

/**
 * The toast after a gift: "Chiamaka got 3 credits." or "12 mentees got 3
 * credits.", naming anyone whose account the server couldn't find. Like
 * remindOutcome, a toast that isn't the whole job done isn't a success.
 */
export function giftOutcome(
  granted: string[],
  unresolved: string[],
): { text: string; tone?: 'success' } {
  const who = granted.length === 1 && granted[0] ? granted[0] : people(granted.length);
  const done = `${who} got ${gift}.`;
  if (unresolved.length === 0) return { text: done, tone: 'success' };
  const accounts = unresolved.length === 1 ? 'an account' : 'accounts';
  return {
    text: `${done} We couldn’t find ${accounts} for ${unresolved.join(', ')}, so they got none.`,
  };
}
