import { existsSync } from 'node:fs';

vi.mock('./vendor/supabase/config', () => ({ SUPABASE_URL: 'https://abc.supabase.co/' }));

const { PERMISSIONS, SECURITY_HEADERS, contentPolicyHeaders, contentSecurityPolicy } =
  await import('./securityHeaders');

const sent = Object.fromEntries(
  SECURITY_HEADERS.flatMap((h) => h.headers).map((h) => [h.key, h.value]),
);
const DAILY = 'https://*.daily.co https://*.dailywebrtc.com https://*.dailywebrtc.net';

describe('SECURITY_HEADERS: enforced on every route', () => {
  it('applies to every route', () => {
    expect(SECURITY_HEADERS.map((h) => h.source)).toEqual(['/:path*']);
  });

  it('states the referrer policy rather than leaving it to the browser default', () => {
    // Only our origin reaches other sites (the meeting host when Join opens a
    // call), never a path like /sessions/{id}.
    expect(sent['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
  });

  it('no site can frame the app, and no file is read as another type', () => {
    expect(sent['X-Frame-Options']).toBe('DENY');
    expect(sent['X-Content-Type-Options']).toBe('nosniff');
  });

  it('sets no content policy of its own: on Vercel Next would read its nonce from that one', () => {
    expect(Object.keys(sent).join()).not.toMatch(/content-security-policy/i);
  });

  it('sends no opener policy: the calendar popup needs its opener (ADR 0001)', () => {
    expect(Object.keys(sent).join()).not.toMatch(/opener|embedder/i);
  });

  it('lends the call’s devices to ourselves and Daily only', () => {
    const daily =
      '(self "https://edufurther.daily.co" "https://*.daily.co" "https://*.dailywebrtc.com" "https://*.dailywebrtc.net")';
    // What daily-js 0.96.0 puts in its iframe's allow, and what its buttons use.
    for (const f of [
      'microphone',
      'camera',
      'autoplay',
      'display-capture',
      'screen-wake-lock',
      'compute-pressure',
      'fullscreen',
      'picture-in-picture',
    ])
      expect(PERMISSIONS[f], f).toBe(daily);
    expect(sent['Permissions-Policy']).toContain(`camera=${daily}, microphone=${daily}`);
    expect(sent['Permissions-Policy']).toContain('geolocation=()');
    expect(sent['Permissions-Policy']).not.toContain('*,');
  });

  it('still lends them to our Daily rooms where wildcards are not understood (Chrome before 108)', () => {
    // That browser is left with only the entries that name one origin.
    const plain = (PERMISSIONS.camera ?? '').match(/"https:[^"*]+"/g);
    expect(plain).toEqual(['"https://edufurther.daily.co"']);
  });
});

describe('the content policy (report-only)', () => {
  /** Every source, and why it is there. A new one needs its reason here. */
  const POLICY: Record<string, string> = {
    // Anything not named below, fonts and the manifest included.
    'default-src': "'self'",
    // Next's scripts and the layout's one inline script carry the nonce; what they load is trusted.
    'script-src': "'self' 'nonce-N' 'strict-dynamic'",
    // style="" attributes on every page; the Mux player's own <style>.
    'style-src': "'self' 'unsafe-inline'",
    // Star mask and wrap capture (data:), photos (Supabase), the player's timeline (Mux).
    'img-src': "'self' data: https://abc.supabase.co https://image.mux.com",
    // Our API, /ingest and /api/monitoring ('self'), sign-in (Supabase), clips and uploads (Mux).
    'connect-src': "'self' https://abc.supabase.co https://*.mux.com",
    // The player's stream and a picked video's preview (blob:), Safari's own playback (Mux).
    'media-src': "'self' blob: https://*.mux.com",
    // The call (Daily), a private PDF in Chrome (blob:).
    'frame-src': `${DAILY} blob:`,
    // /sw.js; the Mux player's and the session recorder's workers (blob:).
    'worker-src': "'self' blob:",
    // A private PDF (FileViewer).
    'object-src': 'blob:',
    // The wrap capture's <base>, on our own stylesheets.
    'base-uri': "'self'",
    'form-action': "'self'",
    'report-uri': '/api/csp-report',
    'report-to': 'csp',
  };

  it('is exactly this', () => {
    const want = Object.entries(POLICY).map(([d, s]) => `${d} ${s}`);
    expect(contentSecurityPolicy('N').split('; ')).toEqual(want);
  });

  it('allows eval in next dev only', () => {
    expect(contentSecurityPolicy('N', true)).toContain("'strict-dynamic' 'unsafe-eval'");
    expect(contentSecurityPolicy('N', false)).not.toContain('unsafe-eval');
  });

  it('reports to a route that exists', () => {
    expect(existsSync(`src/app${POLICY['report-uri']}/route.ts`)).toBe(true);
    expect(contentPolicyHeaders().response['Reporting-Endpoints']).toBe('csp="/api/csp-report"');
  });
});
