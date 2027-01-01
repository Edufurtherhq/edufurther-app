import { readCspReports } from './cspReport';

const HOST = 'app.test';
/** The older format (report-uri): Firefox. */
const uri = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    'csp-report': {
      'document-uri': 'https://app.test/sessions/019ffbe6-8cfc?code=signin-code#frag',
      referrer: 'https://app.test/invite/damilola-7k2x',
      'effective-directive': 'connect-src',
      'original-policy': "default-src 'self'",
      'blocked-uri': 'https://edufurther.daily.co/room-1?t=meeting-token',
      'script-sample': 'const secret = 1',
      disposition: 'report',
      ...over,
    },
  });
/** One Reporting API report (Chrome sends a list of them, Safari one on its own). */
const api = (body: Record<string, unknown> = {}) => ({
  type: 'csp-violation',
  url: 'https://app.test/thank-you/tyt_9f2kQ7xLm3Pz8RwV5nB1cD4e',
  user_agent: 'Someone/1.0',
  body: {
    documentURL: 'https://app.test/thank-you/tyt_9f2kQ7xLm3Pz8RwV5nB1cD4e?x=1',
    effectiveDirective: 'script-src-elem',
    blockedURL: 'inline',
    sourceFile: 'https://app.test/_next/static/chunks/a1.js?dpl=x',
    lineNumber: 12,
    sample: 'const secret = 1',
    disposition: 'enforce',
    ...body,
  },
});

describe('readCspReports', () => {
  it('keeps only named fields: a page as its template, another site as its origin', () => {
    expect(readCspReports(uri(), HOST)).toEqual([
      {
        directive: 'connect-src',
        blocked: 'https://edufurther.daily.co',
        page: '/sessions/[id]',
        disposition: 'report',
      },
    ]);
  });

  it('reads the Reporting API, as a list and as Safari’s single report', () => {
    const kept = {
      directive: 'script-src-elem',
      blocked: 'inline',
      page: '/thank-you/[token]',
      source: '/_next/static/chunks/a1.js',
      line: 12,
      disposition: 'enforce',
    };
    const other = { type: 'deprecation', body: { id: 'x' } };
    expect(readCspReports(JSON.stringify([other, api()]), HOST)).toEqual([kept]);
    expect(readCspReports(JSON.stringify(api()), HOST)).toEqual([kept]);
  });

  it.each([
    ['a socket', 'wss://x.supabase.co/realtime?apikey=secret', 'wss://x.supabase.co'],
    ['a blob', 'blob:https://app.test/0935d881', 'blob:'],
    ['inline data', 'data:text/html,secret', 'data:'],
    ['our own page', 'https://app.test/invite/damilola-7k2x?x=1', '/invite/[code]'],
    ['a sentence', 'my secret is here', '(unknown)'],
    ['nothing', undefined, '(unknown)'],
  ])('what was blocked, %s, never keeps a path, a query or free text', (_n, blocked, kept) => {
    expect(readCspReports(uri({ 'blocked-uri': blocked }), HOST)?.[0]?.blocked).toBe(kept);
  });

  it('drops what isn’t ours to fix: another site’s page, a browser extension', () => {
    expect(readCspReports(uri({ 'document-uri': 'https://evil.test/x' }), HOST)).toEqual([]);
    for (const over of [
      { 'blocked-uri': 'chrome-extension://abc/x.js' },
      { 'source-file': 'moz-extension://abc/x.js' },
      { 'source-file': 'chrome-extension' },
    ])
      expect(readCspReports(uri(over), HOST), JSON.stringify(over)).toEqual([]);
  });

  it('takes at most 20 from one body, and caps every field', () => {
    const many = Array.from({ length: 50 }, () =>
      api({ sourceFile: `https://app.test/_next/${'a'.repeat(500)}` }),
    );
    const reports = readCspReports(JSON.stringify(many), HOST);
    expect(reports).toHaveLength(20);
    expect(reports?.[0]?.source).toHaveLength(200);
  });

  it('is null for a body that is no report', () => {
    for (const text of ['', 'nope', 'null', '[]', '{}', '{"csp-report":"x"}', '[{"type":"x"}]'])
      expect(readCspReports(text, HOST), text).toBeNull();
  });
});
