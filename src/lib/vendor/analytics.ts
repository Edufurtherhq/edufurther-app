import { POSTHOG_ERRORS_LIVE } from '@/lib/config/analytics';
import type { Sink } from '@/lib/analytics/track';

/**
 * PostHog enters the app here and nowhere else (checkBoundaries.vendorSeams).
 * It is loaded with a dynamic import, only once analytics may run (flag on,
 * key set, not a preview), so it is never in the first page's JavaScript.
 *
 * Consent (PRD 30): `cookieless_mode: 'on_reject'` with opted out by default,
 * so before an answer and after a decline PostHog counts without cookies or
 * storage (a server-side hash, no identify, no replay). Accept opts in:
 * persistence, identify, and replay where the app turns it on. Typed events
 * only, plus page leaves for Web Analytics (and exceptions behind their own
 * flag, the error-tracking trial): autocapture, automatic page views, heatmaps, dead and rage clicks,
 * web vitals, surveys, tours and experiments are all off.
/*
 * This module is the eager half (AnalyticsRoot imports it on every page):
 * only the halt switch and the loader. The config, the scrubbers and the
 * wrapper live in ./posthogSetup, loaded with PostHog itself.
 */

/**
 * Marks a part of the page replay never records (intake answers, message
 * dialogs). Here, not in ./posthogSetup, so a dialog can set it without
 * pulling PostHog's setup into the first JavaScript.
 */
export const NO_REPLAY_ATTR = 'data-no-replay';

export type VendorMode = 'cookieless' | 'identified';

export type VendorAnalytics = {
  /** Events go here in either mode; identify only lands once identified. */
  sink: Sink;
  setMode: (mode: VendorMode) => void;
  /** Replay on this route; only ever on while identified. */
  setReplay: (on: boolean) => void;
  /** An error the app caught (an error page): PostHog's exceptions, when on. */
  captureException: (error: unknown) => void;
};

/**
 * Off: analytics went off or a preview started, whether PostHog has loaded,
 * is still loading, or never will. Its own autocapture (exceptions, page
 * leaves) would still fire, so every event stops here (PRD 27: nothing as
 * anyone). Module-level, not on the vendor: a halt must hold before it exists.
 */
let halted = false;

/** Halts (or resumes) everything PostHog would send; callable at any time. */
export function setAnalyticsHalted(on: boolean): void {
  halted = on;
}

/** Read by the lazily loaded half (before_send, captureException). */
export function analyticsHalted(): boolean {
  return halted;
}

let loading: Promise<VendorAnalytics> | null = null;

/** Loads and starts PostHog once per page; later calls get the same instance. */
export function loadAnalytics(key: string, apiHost: string): Promise<VendorAnalytics> {
  // The exception capture and web vitals are our own bundled chunks too (no
  // external script), registered before init; exceptions only when PostHog
  // errors are on.
  loading ??= Promise.all([
    import('posthog-js'),
    import('posthog-js/dist/web-vitals'),
    POSTHOG_ERRORS_LIVE ? import('posthog-js/dist/exception-autocapture') : null,
    import('./posthogSetup'),
  ]).then(([{ default: posthog }, , , { vendorConfig, wrap }]) => {
    posthog.init(key, vendorConfig(apiHost));
    return wrap(posthog);
  });
  return loading;
}

/** Tests only. */
export function resetVendorForTests() {
  loading = null;
  halted = false;
}
