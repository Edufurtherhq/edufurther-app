import { CSP_REPORT_TYPES, readCspReports } from '@/lib/cspReport';
import { textUpTo } from '@/lib/utils/requestBody';

/**
 * Where browsers send what the content policy would have blocked (ADR 0017).
 * Each becomes one cleaned line in this server's own log ("csp_report"), and
 * nothing is passed on: anyone can post here, so it must never be a way to
 * spend Sentry's or PostHog's quota. Outside src/proxy.ts's matcher, so a
 * report costs one function call and no session check.
 */

/** A browser's batch is a few kB; each report repeats the policy. */
const MAX_BYTES = 64 * 1024;

/** Lines one server writes a minute. Past it reports are dropped: the first few say it all. */
const MAX_LINES_A_MINUTE = 60;
let minute = 0;
let lines = 0;

function mayLog(): boolean {
  const now = Math.floor(Date.now() / 60_000);
  if (now !== minute) {
    minute = now;
    lines = 0;
  }
  return ++lines <= MAX_LINES_A_MINUTE;
}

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
  return answer(204);
}
