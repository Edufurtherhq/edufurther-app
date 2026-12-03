/**
 * PENDING BACKEND: the thank-you video invite (decision 372). Merged on the
 * backend's development branch, not yet in the published spec; hand-written
 * here and answered by the phase A mock (`pendingOk`). When the client is
 * regenerated, delete these and `tsc` lists every call to move.
 */

export type WireThankYouStatus = 'invited' | 'uploaded' | 'approved' | 'rejected';

/** GET /api/v1/thank-you-videos/invites/{token} (no auth: the token is the credential). */
export type WireThankYouInvite = {
  mentee_first_name: string | null;
  mentor_first_name: string | null;
  status: WireThankYouStatus;
  /** The server's limit (90); the copy says 60 (owner). */
  max_seconds: number;
  /** Coming later: absent until the backend sends it. */
  mentor_slug?: string | null;
  /** Coming later: a calendar date (YYYY-MM-DD). */
  send_by?: string | null;
};

/** POST …/invites/{token}/upload, body `{ consent: true, consent_version }`. */
export type WireThankYouUploadStart = { upload_url: string };

export type PendingThankYouResponses = {
  'GET /api/v1/thank-you-videos/invites/{token}': WireThankYouInvite;
  'POST /api/v1/thank-you-videos/invites/{token}/upload': WireThankYouUploadStart;
};
