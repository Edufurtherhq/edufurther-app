/**
 * PENDING BACKEND: the admin review's single row, GET
 * /admin/thank-you-videos/{invite_id} (backend #759, not yet released). It
 * answers the list's row shape (`AdminThankYouVideoRead`); the release adds
 * `last_reminded_at`, which this page doesn't read (reminders are PR 4). When
 * the client is regenerated with it, delete this and `tsc` points at the call.
 */
import type { components } from '@/lib/api/generated/schema';

export type PendingAdminThankYouResponses = {
  'GET /api/v1/admin/thank-you-videos/{invite_id}': components['schemas']['AdminThankYouVideoRead'];
};
