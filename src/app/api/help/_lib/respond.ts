import { NextResponse, type NextRequest } from 'next/server';
import type { HelpRole } from '@/types/help';
import { ProductLiftError, productLiftConfigured } from '@/lib/vendor/productlift/client';
import { verifiedUserId } from '@/lib/vendor/supabase/server';

/**
 * What every /api/help read route shares: same origin only, a signed-in
 * member only (Help is for members, owner 2026-12-10), 503 while ProductLift
 * isn't configured, and our own status codes for ProductLift's failures.
 * Nothing here says why ProductLift failed: the page shows its error state.
 */

export function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  return origin === null || origin === request.nextUrl.origin;
}

/** An error, or nothing to show: never kept by a browser or a CDN. */
export function fail(status: number, retryAfter?: number): NextResponse {
  const res = NextResponse.json({ error: status }, { status });
  res.headers.set('cache-control', 'no-store');
  if (retryAfter !== undefined) res.headers.set('retry-after', String(Math.ceil(retryAfter)));
  return res;
}

/**
 * A member's own answer, never kept by a browser or a CDN. The server's
 * ProductLift cache (tagged, busted by every write) and React Query already
 * spare the portal; a browser copy (it was `max-age=60`) outlived those
 * busts, so a vote's refetch read the old count back for up to a minute.
 */
export function ok<T>(body: T): NextResponse {
  const res = NextResponse.json(body);
  res.headers.set('cache-control', 'no-store');
  return res;
}

/** `?role=` — whose help to show. Anything else is a bad request. */
export function roleParam(request: NextRequest): HelpRole | null {
  const role = request.nextUrl.searchParams.get('role');
  return role === 'mentee' || role === 'mentor' ? role : null;
}

/**
 * Same origin, signed in, ProductLift configured: null when all hold, else
 * the answer (403, 401, 503). Runs before a route reads its parameters, so a
 * signed-out caller learns nothing from them.
 */
export async function gate(request: NextRequest): Promise<NextResponse | null> {
  if (!sameOrigin(request)) return fail(403);
  if (!(await verifiedUserId())) return fail(401);
  if (!productLiftConfigured()) return fail(503);
  return null;
}

/**
 * Runs a read and turns a failure into a status: ProductLift's 404 → 404,
 * its rate limit → 503 with Retry-After, anything else → 502. Rate limits and
 * failures go to the server log by kind and status only: never a URL or a
 * header, which would carry the key or a member's search.
 */
export async function run<T>(read: () => Promise<T>): Promise<NextResponse> {
  try {
    return ok(await read());
  } catch (e) {
    return failFor(e);
  }
}

/**
 * A failure as our status: 404, 503 (Retry-After when rate-limited), else
 * 502. Logged without detail: the kind and status, never a body.
 */
export function failFor(e: unknown): NextResponse {
  if (e instanceof ProductLiftError) {
    if (e.kind === 'not_found') return fail(404);
    if (e.kind === 'not_configured') return fail(503);
    console.error(`[help] ProductLift ${e.kind}`, e.status ?? '');
    if (e.kind === 'rate_limited') return fail(503, e.retryAfter ?? 60);
    return fail(502);
  }
  console.error('[help] request failed', e instanceof Error ? e.name : typeof e);
  return fail(502);
}
