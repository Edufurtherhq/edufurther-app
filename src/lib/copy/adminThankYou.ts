/**
 * Admin Thank-you videos (decision 372; Admin Thank-you videos.dc.html).
 * Words from the design's markup and script; reviewed against the ux-writer
 * rules. The page header is ADMIN_PAGES.thankYou (copy/admin).
 */
import type { ThankYouStatus, ThankYouTab } from '@/lib/api/data/adminThankYou';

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
  columns: { mentee: 'Mentee', mentor: 'Mentor', video: 'Video', status: 'Status' },
  /** "0:48 · sent Dec 2"; "Sent Dec 2" with no length. */
  video: (length: string | null, sent: string) =>
    length ? `${length} · sent ${sent}` : `Sent ${sent}`,
  noVideo: 'No video yet',
  /** The phone row's line under the name. */
  narrow: (mentor: string, info: string) => `To ${mentor} · ${info}`,
  open: (mentee: string, mentor: string) => `Review ${mentee}’s video for ${mentor}`,
  /** A person the API sends no name for (a migrated account). */
  noName: 'No name',
  /** A link to one video (the review team's emails) that the API doesn't know: 404. */
  gone: 'We couldn’t find that video. It may have been deleted.',
  /** That link failed another way. */
  openFailed: 'We couldn’t open that video. Try the link again in a moment.',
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
