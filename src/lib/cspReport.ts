import { scrubUrl } from '@/lib/analytics/scrub';

/**
 * A browser's report of what the content policy would have blocked (ADR 0017),
 * cut down to what may be kept. The raw report holds the page's whole address
 * (session ids, invite codes, a sign-in `?code=`) and the browser sends it
 * without asking, so a line is BUILT from named fields, never copied:
 * - our pages as their route template, never a query or a fragment;
 * - another site as its origin only (Daily's room and token are in the rest);
 * - never the code sample, the referrer, the policy or the user agent.
 * Anyone can post one, so nothing in it is trusted either.
 */
export type CspReport = {
  directive: string;
  /** A keyword (inline, eval), a scheme (blob:), an origin, or one of our own files. */
  blocked: string;
  page: string;
  /** The script that asked, when the browser says. */
  source?: string;
  line?: number;
  /** 'report' while report-only, 'enforce' once it blocks. */
  disposition: 'report' | 'enforce';
};

export const CSP_REPORT_TYPES = ['application/csp-report', 'application/reports+json'];

/** One browser batch holds a page's worth; more is not a browser. */
const MAX_REPORTS = 20;
const MAX_FIELD = 200;

type Fields = Record<string, unknown>;
const isFields = (v: unknown): v is Fields => !!v && typeof v === 'object' && !Array.isArray(v);

function parsed(value: unknown): URL | null {
  if (typeof value !== 'string') return null;
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** A browser extension's own script, not ours to fix. Chrome may send the scheme alone. */
const fromExtension = (value: unknown) =>
  typeof value === 'string' && /^[a-z-]*extension(:|$)/i.test(value);

/** An address with nothing personal left: ours as a template or a built file, others as an origin. */
function place(url: URL, host: string): string {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return url.host ? `${url.protocol}//${url.host}` : url.protocol;
  }
  if (url.host !== host) return url.origin;
  return url.pathname.startsWith('/_next/') ? url.pathname : scrubUrl(url.pathname);
}

function toReport(f: Fields, host: string): CspReport | null {
  // The two formats name the same things differently (report-uri, Reporting API).
  const page = parsed(f['document-uri'] ?? f.documentURL);
  const directive = f['effective-directive'] ?? f.effectiveDirective ?? f['violated-directive'];
  const blockedRaw = f['blocked-uri'] ?? f.blockedURL;
  const sourceRaw = f['source-file'] ?? f.sourceFile;
  const line = f['line-number'] ?? f.lineNumber;
  // Only our own pages: a report about another site is junk.
  if (!page || page.host !== host || typeof directive !== 'string') return null;
  const name = /^[a-z-]{1,40}/.exec(directive)?.[0];
  if (!name || fromExtension(blockedRaw) || fromExtension(sourceRaw)) return null;
  const blockedUrl = parsed(blockedRaw);
  const keyword = typeof blockedRaw === 'string' && /^[a-z-]{1,40}$/.test(blockedRaw);
  const source = parsed(sourceRaw);
  return {
    directive: name,
    blocked: (blockedUrl
      ? place(blockedUrl, host)
      : keyword
        ? (blockedRaw as string)
        : '(unknown)'
    ).slice(0, MAX_FIELD),
    page: scrubUrl(page.pathname),
    ...(source ? { source: place(source, host).slice(0, MAX_FIELD) } : {}),
    ...(typeof line === 'number' && Number.isInteger(line) ? { line } : {}),
    disposition: f.disposition === 'enforce' ? 'enforce' : 'report',
  };
}

/** The reports in a body, cleaned; null when it isn't a report at all. */
export function readCspReports(text: string, host: string): CspReport[] | null {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  // The Reporting API sends a list, of every kind of report. report-uri sends
  // one object: { 'csp-report': … }, or from Safari a single Reporting API one.
  const found = (Array.isArray(body) ? body : [body]).map((r) =>
    !isFields(r) ? null : r.type === 'csp-violation' ? r.body : r['csp-report'],
  );
  const reports = found.filter(isFields).slice(0, MAX_REPORTS);
  if (!reports.length) return null;
  return reports.map((r) => toReport(r, host)).filter((r) => r !== null);
}
