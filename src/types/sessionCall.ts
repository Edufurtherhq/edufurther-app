/**
 * The call page's own closed list of why a Daily call didn't start (ADR 0016).
 * What the page shows, what call-report and analytics carry, and what Sentry
 * sees: a code, never Daily's message.
 */
export const CALL_REASONS = [
  'cam_blocked_site',
  'cam_blocked_os',
  'cam_in_use',
  'cam_not_found',
  'browser_unsupported',
  'load_failed',
  'join_error',
  'closed',
] as const;

export type CallReason = (typeof CALL_REASONS)[number];

/** What call-report records: joined, a failure (with its reason), or left. */
export type CallOutcome = 'joined' | 'join_error' | 'load_failed' | 'left';
