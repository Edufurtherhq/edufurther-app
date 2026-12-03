import type { components } from '@/lib/api/generated/schema';

/**
 * The thank-you video invite (decision 372) is in the published spec (backend
 * release #760). PENDING BACKEND: only the two fields backend #759 adds,
 * `mentor_slug` and `send_by`, absent until that release. When the client is
 * regenerated with them, delete this file and `tsc` lists every use.
 */
export type WireThankYouStatus = components['schemas']['ThankYouInviteStatus'];

export type WireThankYouInvite = components['schemas']['ThankYouInviteRead'] & {
  /** Coming with backend #759: the mentor's profile slug. */
  mentor_slug?: string | null;
  /** Coming with backend #759: a calendar date (YYYY-MM-DD). */
  send_by?: string | null;
};
