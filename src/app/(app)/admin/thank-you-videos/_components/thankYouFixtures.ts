import type { WireAdminThankYouVideo } from '@/lib/api/data/adminThankYou';

/** The Thank-you videos tests' shared rows. Invite ids are UUIDs; the address opens nothing else. */
export const V = (n: number) => `0a1b2c3d-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
/** Row n's mentee account. */
export const U = (n: number) => `5e1d0000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;

export const wire = (over: Partial<WireAdminThankYouVideo>): WireAdminThankYouVideo => ({
  id: V(1),
  campaign: 'thank-you-2026',
  status: 'uploaded',
  mentee_first_name: 'Chiamaka',
  mentee_last_name: 'Okafor',
  mentee_id: U(1),
  mentor_id: 'm1',
  mentor_first_name: 'Ada',
  mentor_last_name: 'Eze',
  consent_at: '2026-12-02T10:00:00Z',
  consent_version: '2026-11',
  duration_seconds: 48,
  has_clip: true,
  created_at: '2026-12-02T10:00:00Z',
  updated_at: '2026-12-02T10:00:00Z',
  reviewed_by: null,
  reviewed_at: null,
  review_reason: null,
  last_reminded_at: null,
  ...over,
});

/** A waiting invite (no clip yet). */
export const waiting = (n: number, first: string, last: string, mentor: string, over = {}) =>
  wire({
    id: V(n),
    mentee_id: U(n),
    status: 'invited',
    mentee_first_name: first,
    mentee_last_name: last,
    mentor_first_name: mentor,
    has_clip: false,
    duration_seconds: null,
    ...over,
  });

/** An approved video; `mentee_id: null` is a deleted account. */
export const approved = (n: number, first: string, last: string, mentor: string, over = {}) =>
  wire({
    id: V(n),
    mentee_id: U(n),
    status: 'approved',
    mentee_first_name: first,
    mentee_last_name: last,
    mentor_first_name: mentor,
    ...over,
  });
