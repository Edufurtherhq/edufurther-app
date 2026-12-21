import type { DailyCameraErrorType, DailyFatalErrorType } from '@daily-co/daily-js';
import type { CallOutcome, CallReason } from '@/types/sessionCall';

// Type-only imports: this file never pulls daily-js into a bundle.

/** A `camera-error`: its type, and for `permissions` who blocked it. */
export type CameraErrorLike = { type: DailyCameraErrorType; blockedBy?: 'user' | 'browser' };

/**
 * Daily's camera-error types in our words. `constraints` and `unknown` have
 * no message of their own in the design, so they read as a join error.
 */
export function cameraReason(e: CameraErrorLike): CallReason {
  switch (e.type) {
    case 'permissions':
      return e.blockedBy === 'browser' ? 'cam_blocked_os' : 'cam_blocked_site';
    case 'cam-in-use':
    case 'mic-in-use':
    case 'cam-mic-in-use':
      return 'cam_in_use';
    case 'not-found':
      return 'cam_not_found';
    case 'undefined-mediadevices':
      return 'browser_unsupported';
    case 'constraints':
    case 'unknown':
      return 'join_error';
  }
}

/**
 * Daily's fatal `error` types in our words; none (no error object) is a join
 * error. nbf-room and nbf-token never get here: they are `notOpenYet`.
 */
export function fatalReason(type: DailyFatalErrorType | undefined): CallReason {
  switch (type) {
    case 'connection-error':
      return 'load_failed';
    case 'exp-token':
    case 'exp-room':
      return 'closed';
    default:
      return 'join_error';
  }
}

/**
 * The room or the token isn't valid yet: what call-token's 409 room-not-open
 * says, so the page handles it the same way (back to the session page).
 */
export function notOpenYet(type: DailyFatalErrorType | undefined): boolean {
  return type === 'nbf-room' || type === 'nbf-token';
}

/** The call-report outcome a failure is recorded under: only a load failure is its own. */
export function outcomeFor(reason: CallReason): Exclude<CallOutcome, 'joined' | 'left'> {
  return reason === 'load_failed' ? 'load_failed' : 'join_error';
}
