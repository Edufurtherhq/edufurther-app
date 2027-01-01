import { after } from 'next/server';
import { CSP_REPORT_TYPES, readCspReports } from '@/lib/cspReport';
import { textUpTo } from '@/lib/utils/requestBody';
import { cspReportKey, reportCspReports } from '@/lib/vendor/errors';

/**
 * Where browsers send what the content policy would have blocked (ADR 0017).
 * Each becomes one cleaned line in this server's own log ("csp_report"), and
 * each different one also goes to Sentry, which outlives the log's single day.
 * Anyone can post here, so both are limited. Outside src/proxy.ts's matcher, so
 * a report costs one function call and no session check.
 */

/** A browser's batch is a few kB; each report repeats the policy. */
const MAX_BYTES = 64 * 1024;

/**
 * At most `max` yeses per `windowMs` on this server, and with a key, one for
 * each key. In memory on purpose: a shared count would cost a call per report.
 */
function allowance(max: number, windowMs: number): (key?: string) => boolean {
  let window = 0;
  let used = 0;
  const seen = new Set<string>();
  return (key) => {
    const now = Math.floor(Date.now() / windowMs);
    if (now !== window) {
      window = now;
      used = 0;
      seen.clear();
    }
    if (used >= max || (key !== undefined && seen.has(key))) return false;
    used++;
    if (key !== undefined) seen.add(key);
    return true;
  };
}

/** Past 60 lines a minute the first few say it all. */
const mayLog = allowance(60, 60_000);
/**
 * Ten different reports an hour. Real ones are few (one missing host on a few
 * pages), and a server flooded with false ones all month sends about 7,000
 * events, a seventh of the 50,000 in Sentry's Team plan.
 */
const maySend = allowance(10, 3_600_000);

const answer = (status: number) => new Response(null, { status });

export async function POST(request: Request): Promise<Response> {
  const type = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (!type || !CSP_REPORT_TYPES.includes(type)) return answer(415);
  const text = await textUpTo(request, MAX_BYTES);
  if (text === null) return answer(413);
  const reports = readCspReports(text, request.headers.get('host') ?? new URL(request.url).host);
  if (!reports) return answer(400);
  for (const r of reports) {
    if (mayLog()) console.warn(JSON.stringify({ evt: 'csp_report', ...r }));
  }
  const fresh = reports.filter((r) => maySend(JSON.stringify(cspReportKey(r))));
  // After the response, so a slow or failed send never touches it.
  if (fresh.length) after(() => reportCspReports(fresh));
  return answer(204);
}
