/**
 * The browser security headers (ADR 0017). Two kinds:
 * - SECURITY_HEADERS never change, so next.config.ts sends them on every route,
 *   the ones src/proxy.ts skips included;
 * - the content policy carries a nonce made for one page load, so src/proxy.ts
 *   builds it (contentPolicyHeaders). Report-only for now: nothing is blocked.
 * Relative imports only: next.config.ts loads this outside the `@/` alias.
 */
import { DAILY_FRAME_HOSTS, DAILY_ROOM_ORIGIN } from './vendor/daily/hosts';
import { MUX_IMAGE_HOST, MUX_MEDIA_HOST } from './vendor/mux/hosts';
import { SUPABASE_URL } from './vendor/supabase/config';

const SELF_ONLY = '(self)';
const OFF = '()';
/**
 * Ourselves and Daily's iframe. A page can only lend a frame what it may use
 * itself. Our exact Daily origin is for Chrome before 108, which skips or never
 * matches a wildcard here and keeps the rest of the list.
 */
const SELF_AND_DAILY = `(self ${[DAILY_ROOM_ORIGIN, ...DAILY_FRAME_HOSTS]
  .map((h) => `"${h}"`)
  .join(' ')})`;

/**
 * What a page may ask the device for. The Daily rows are what daily-js puts in
 * its iframe's `allow` (0.96.0), plus full screen and picture-in-picture. A
 * feature left out keeps the browser's default. Chromium only: Safari and
 * Firefox ignore this header and go by the iframe's `allow`.
 */
export const PERMISSIONS: Readonly<Record<string, string>> = {
  camera: SELF_AND_DAILY,
  microphone: SELF_AND_DAILY,
  'display-capture': SELF_AND_DAILY,
  autoplay: SELF_AND_DAILY,
  fullscreen: SELF_AND_DAILY,
  'picture-in-picture': SELF_AND_DAILY,
  'screen-wake-lock': SELF_AND_DAILY,
  'compute-pressure': SELF_AND_DAILY,
  // The Mux player asks for it on a protected clip.
  'encrypted-media': SELF_ONLY,
  // Copy link.
  'clipboard-write': SELF_ONLY,
  // Never used here.
  accelerometer: OFF,
  bluetooth: OFF,
  'clipboard-read': OFF,
  geolocation: OFF,
  gyroscope: OFF,
  hid: OFF,
  'idle-detection': OFF,
  'local-fonts': OFF,
  magnetometer: OFF,
  midi: OFF,
  payment: OFF,
  serial: OFF,
  usb: OFF,
  'window-management': OFF,
  'xr-spatial-tracking': OFF,
};

export const SECURITY_HEADERS = [
  {
    source: '/:path*',
    headers: [
      // What browsers do by default, stated so it no longer depends on the
      // default. Other sites (the meeting host when Join opens a call) get our
      // origin, never a path such as /sessions/{id}. Not `no-referrer`: that
      // also strips the origin, which sign-in providers may need.
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      // No site may put ours in a frame, our own pages included (none do). Not an
      // enforced `frame-ancestors` policy: on Vercel Next read that one instead of
      // the page's own (contentPolicyHeaders) and gave its scripts no nonce.
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      {
        key: 'Permissions-Policy',
        value: Object.entries(PERMISSIONS)
          .map(([feature, allowed]) => `${feature}=${allowed}`)
          .join(', '),
      },
    ],
  },
];

/** Request header carrying this page load's nonce to the root layout, as Next's CSP guide names it. */
export const NONCE_HEADER = 'x-nonce';
export const REPORT_ONLY_HEADER = 'Content-Security-Policy-Report-Only';

/** Where browsers send what the policy would have blocked (app/api/csp-report). */
export const CSP_REPORT_PATH = '/api/csp-report';
const REPORT_GROUP = 'csp';

/** Supabase's origin, or none when sign-in is off. A malformed one fails the build. */
const SUPABASE_ORIGIN = SUPABASE_URL ? [new URL(SUPABASE_URL).origin] : [];

/**
 * What a page may load, and from where. PostHog (/ingest) and Sentry
 * (/api/monitoring) go through this site, so neither vendor is named.
 */
function policyFor(nonce: string, dev: boolean): Record<string, readonly string[]> {
  return {
    // Fonts, the web manifest and anything not listed: this site only.
    'default-src': ["'self'"],
    // A script runs with this load's nonce, or because one that has it loaded
    // it (the app's own chunks, the player's Cast script). 'self' is for
    // browsers too old for 'strict-dynamic', which otherwise overrides it.
    'script-src': [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      // React rebuilds server stacks with eval in `next dev`, never in production.
      ...(dev ? ["'unsafe-eval'"] : []),
    ],
    // Inline styles stay: pages are full of style="" attributes, which can't
    // carry a nonce, and the Mux player writes its own <style>.
    'style-src': ["'self'", "'unsafe-inline'"],
    // data: the star rating's mask and the wrap's page capture. Supabase: photos.
    'img-src': ["'self'", 'data:', ...SUPABASE_ORIGIN, MUX_IMAGE_HOST],
    // Supabase: sign-in, and photos the wrap capture reads. Mux: clips and uploads.
    'connect-src': ["'self'", ...SUPABASE_ORIGIN, MUX_MEDIA_HOST],
    // blob: the player's stream, and a picked video before it is sent.
    'media-src': ["'self'", 'blob:', MUX_MEDIA_HOST],
    // The call page's Daily iframe, the only one in the app; and a private PDF
    // (below), which Chrome checks as a frame too.
    'frame-src': [...DAILY_FRAME_HOSTS, 'blob:'],
    // blob: the Mux player's and the session recorder's workers. 'self': /sw.js.
    'worker-src': ["'self'", 'blob:'],
    // A private PDF, shown from memory (FileViewer).
    'object-src': ['blob:'],
    // Not 'none': the wrap capture sets a <base> on our stylesheets to read their fonts.
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    // Both: a browser that knows report-to ignores report-uri.
    'report-uri': [CSP_REPORT_PATH],
    'report-to': [REPORT_GROUP],
  };
}

export function contentSecurityPolicy(
  nonce: string,
  dev = process.env.NODE_ENV === 'development',
): string {
  return Object.entries(policyFor(nonce, dev))
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; ');
}

/**
 * One page load's policy: `request` goes to the render, where Next reads the
 * nonce for its own scripts out of the policy and the layout reads NONCE_HEADER;
 * `response` goes to the browser. A new random nonce every call. The request's
 * is under the enforced name, which Next reads first; no browser ever sees it.
 */
export function contentPolicyHeaders(): {
  request: Record<string, string>;
  response: Record<string, string>;
} {
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy(nonce);
  return {
    request: { [NONCE_HEADER]: nonce, 'Content-Security-Policy': policy },
    response: {
      [REPORT_ONLY_HEADER]: policy,
      'Reporting-Endpoints': `${REPORT_GROUP}="${CSP_REPORT_PATH}"`,
    },
  };
}

/**
 * The service worker (public/sw.js, ADR 0011) is always revalidated, so a fix
 * to it reaches every device on its next visit. The offline page too: it is
 * precached at install, and a stale copy would outlive its own fix.
 */
export const PWA_HEADERS = [
  { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
  { source: '/offline.html', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
];
