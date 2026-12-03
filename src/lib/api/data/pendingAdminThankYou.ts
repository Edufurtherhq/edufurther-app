/**
 * PENDING BACKEND: what backend #759 adds to the admin thank-you videos, not
 * yet in the published spec: the single row, GET
 * /admin/thank-you-videos/{invite_id} (the list's row shape), each row's
 * `last_reminded_at`, and POST /admin/thank-you-videos/remind. When the client
 * is regenerated with them, delete this and `tsc` points at every use.
 */
import type { components } from '@/lib/api/generated/schema';

/** A list row, with the stamp of the last reminder (manual or automatic). */
export type WireAdminThankYouVideo = components['schemas']['AdminThankYouVideoRead'] & {
  /** ISO datetime; null before any reminder. */
  last_reminded_at?: string | null;
};

/**
 * Why one invite got no reminder. `reminded_recently`: reminded in the last
 * 24 h, or an automatic one is due in the next 24 h. `send_unknown`: the
 * outcome isn't known and the stamp is kept, so no retry straight away.
 */
export type RemindSkipReason =
  | 'not_found'
  | 'not_invited'
  | 'expired'
  | 'reminded_recently'
  | 'opted_out'
  | 'no_contact'
  | 'send_failed'
  | 'send_unknown';

export type WireRemindBody = { invite_ids: string[] };
export type WireRemindResult = {
  sent: string[];
  skipped: { invite_id: string; reason: RemindSkipReason }[];
};

export type PendingAdminThankYouResponses = {
  'GET /api/v1/admin/thank-you-videos/{invite_id}': WireAdminThankYouVideo;
  'POST /api/v1/admin/thank-you-videos/remind': WireRemindResult;
};
