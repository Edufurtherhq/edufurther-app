import { NextResponse, type NextRequest } from 'next/server';
import { enterSession, type EnterStatuses } from '@/lib/api/data/sessionEnter';
import { safeReturnTo } from '@/lib/utils/safeReturnTo';
import { dailyEmbedLive } from '@/lib/config/dailyEmbed';
import {
  ENTER_PARAM,
  isDailyRoom,
  OPEN_IN_SAFARI,
  OPEN_PARAM,
  SESSION_ID,
  safariHandoff,
  type EnterProblem,
} from '@/lib/utils/sessionEnter';
import { ACCESS_TOKEN_HEADER } from '@/lib/vendor/supabase/server';
import { safeDecode } from '@/lib/utils/text';

/**
 * `/sessions/{id}/enter`: where Join and Rejoin link to (#207, ADR 0009). It
 * records the arrival on the server, then redirects to the call, so every way
 * of opening the link counts (click, middle-click, "open in new tab", drag),
 * the server's clock decides the window, and the call link never sits in the
 * page.
 *
 * A GET with a side effect: only a navigation started on this site (or typed,
 * or from a bookmark) may record anything, which Sec-Fetch-Site tells us; a
 * request that says it is a prefetch records nothing; and nothing links to it
 * with next/link, so the router never prefetches it.
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id: raw } = await ctx.params;
  const id = safeDecode(raw) ?? raw;
  // The proxy only cleans paths without a dot, so act on nothing else.
  // Its id isn't logged: one that fails the check is the request's text, not ours.
  if (!SESSION_ID.test(id)) {
    logEnter({ branch: 'refused' });
    return see(request, '/bookings');
  }
  const page = `/sessions/${encodeURIComponent(id)}`;

  // Older browsers send no Sec-Fetch-Site; every current one does.
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') {
    logEnter({ branch: 'refused', session_id: id });
    return see(request, page);
  }
  // A prefetch or prerender (a browser's speculation, a link preview) is not
  // someone arriving: record nothing.
  const purpose = `${request.headers.get('sec-purpose') ?? ''} ${request.headers.get('purpose') ?? ''}`;
  if (/prefetch/i.test(purpose)) {
    logEnter({ branch: 'prefetch', session_id: id });
    return see(request, page);
  }

  const outcome = await enterSession({
    sessionId: id,
    accessToken: request.headers.get(ACCESS_TOKEN_HEADER),
    origin: request.nextUrl.origin,
  });
  logEnter({
    branch: outcome.to,
    session_id: id,
    ...(outcome.to === 'page' && outcome.problem ? { problem: outcome.problem } : {}),
    ...statusFields(outcome.statuses),
  });
  switch (outcome.to) {
    case 'call': {
      // A Daily room runs inside our own call page (ADR 0016), which asks for
      // its own token: the room link isn't passed on. The arrival is recorded.
      if (dailyEmbedLive() && isDailyRoom(outcome.url)) return see(request, `${page}/call`);
      // The installed app on iOS asked for Safari (ADR 0013): a Meet link only,
      // and only the server's own. Anything else goes as before.
      const asked = request.nextUrl.searchParams.get(OPEN_PARAM) === OPEN_IN_SAFARI;
      return see(request, (asked && safariHandoff(outcome.url)) || outcome.url);
    }
    case 'login':
      return see(request, `/login?next=${encodeURIComponent(safeReturnTo(page, '/bookings'))}`);
    case 'page':
      return see(request, outcome.problem ? `${page}?${ENTER_PARAM}=${outcome.problem}` : page);
  }
}

/**
 * One line per request, so a Join that never reached the call can be traced
 * (the 11 Dec incident: nine presses, nine links, no call). Built field by
 * field from what is safe: never the call link, the token or any header.
 */
type EnterLog = {
  branch: 'call' | 'page' | 'login' | 'refused' | 'prefetch';
  session_id?: string;
  problem?: EnterProblem;
  joinStatus?: number;
  doorStatus?: number;
};

function logEnter(entry: EnterLog) {
  console.info(JSON.stringify({ evt: 'session_enter', ...entry }));
}

function statusFields(s: EnterStatuses): Pick<EnterLog, 'joinStatus' | 'doorStatus'> {
  return {
    ...(s.join === undefined ? {} : { joinStatus: s.join }),
    ...(s.door === undefined ? {} : { doorStatus: s.door }),
  };
}

/** 303: the browser follows with a GET, and nothing here may be cached. */
function see(request: NextRequest, to: string): NextResponse {
  const res = NextResponse.redirect(new URL(to, request.nextUrl.origin), 303);
  res.headers.set('Cache-Control', 'no-store');
  // The call's site learns nothing of our pages from the referrer.
  res.headers.set('Referrer-Policy', 'no-referrer');
  return res;
}
