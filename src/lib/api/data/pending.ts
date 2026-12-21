/**
 * **PENDING BACKEND** — every call and shape the published spec doesn't have
 * yet. One file on purpose: when the client is regenerated, delete what
 * shipped here and `tsc` lists every call site to move onto the typed client.
 * The phase A mock answers these shapes (respond.ts `pendingOk`); the browser
 * calls them through `pendingCall`.
 *
 * Now: the onboarding completion's `409` body (the spec types it empty; the
 * codes are `components['schemas']['OnboardingRequirement']`), Admin
 * Analytics (`pendingAnalytics.ts`, nothing left), and the call page's
 * call-token and call-report (backend Join fix Part 2, ADR 0016).
 */
import type { CallOutcome, CallReason } from '@/types/sessionCall';
import type { PendingAnalyticsResponses } from './pendingAnalytics';

/** #3: the completion refusal names what is missing. */
export type PendingIncomplete = { missing?: unknown };

/** POST /sessions/{id}/call-token: a Daily room and a meeting token minted for the caller. */
export type PendingCallToken = { room_url: string; meeting_token: string; expires_at: string };

/** POST /sessions/{id}/call-report: what happened to the call, by our reason codes. */
export type PendingCallReport = { outcome: CallOutcome; type?: CallReason };

/** "METHOD path" → its success body, for each pending call. */
export type PendingResponses = PendingAnalyticsResponses & {
  'POST /api/v1/sessions/{session_id}/call-token': PendingCallToken;
  /** 204, no body. */
  'POST /api/v1/sessions/{session_id}/call-report': undefined;
};

/** "METHOD path" → its request body, for the pending calls that send one. */
export type PendingBodies = {
  'POST /api/v1/sessions/{session_id}/call-report': PendingCallReport;
};
