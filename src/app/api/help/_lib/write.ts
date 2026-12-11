import { NextResponse, type NextRequest } from 'next/server';
import { fetchMemberName } from '@/lib/api/data/memberName';
import { productLiftConfigured } from '@/lib/vendor/productlift/client';
import type { Member } from '@/lib/vendor/productlift/member';
import { countToday, usedToday } from '@/lib/vendor/runtimeCache';
import { verifiedMember } from '@/lib/vendor/supabase/server';
import { fail, failFor, sameOrigin } from './respond';

/**
 * What every /api/help write shares, stricter than the reads (respond.ts):
 * the browser must say it's this site (a write without an Origin is
 * refused), the body is small JSON, the member is verified here and only
 * ever acts as themselves, and a daily limit is checked before ProductLift
 * is called and counted once the write succeeded. Nothing says why
 * ProductLift failed.
 */

/** No help write needs more: a title, details or a comment. */
const BODY_MAX_BYTES = 16 * 1024;

/** The JSON body as an object, or null (missing, too big, not JSON, not an object). */
export async function jsonBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
    return null;
  const text = await request.text().catch(() => '');
  if (!text || new TextEncoder().encode(text).length > BODY_MAX_BYTES) return null;
  try {
    const v: unknown = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** The member's own answer: never kept by a browser or a CDN. */
function own<T>(body: T, status = 200): NextResponse {
  const res = NextResponse.json(body, { status });
  res.headers.set('cache-control', 'no-store');
  return res;
}

async function memberOf(): Promise<Member | null> {
  const v = await verifiedMember();
  if (!v) return null;
  return { id: v.id, email: v.email, name: () => fetchMemberName(v.accessToken) };
}

type WriteOptions<I> = {
  /** The JSON body, checked and cleaned; null is a 400. Without it, no body is read. */
  input?: (body: Record<string, unknown>) => I | null;
  /** Counted against the member's daily limit: its kind and how many a day. */
  limit?: { kind: string; perDay: number };
  /** 201 for a create. */
  status?: number;
};

/**
 * Runs `write` as the verified member: 403 another site (or no Origin), 400
 * a body `input` refuses, 401 signed out, 503 not configured or ProductLift
 * rate-limited, 429 over the daily limit, 404 not found or not writable
 * here, 502 anything else.
 */
export async function guardedWrite<T, I>(
  request: NextRequest,
  { input, limit, status }: WriteOptions<I>,
  write: (member: Member, input: I) => Promise<T>,
): Promise<NextResponse> {
  if (request.headers.get('origin') !== request.nextUrl.origin) return fail(403);
  let parsed = undefined as I;
  if (input) {
    const body = await jsonBody(request);
    const value = body && input(body);
    if (value === null || value === undefined) return fail(400);
    parsed = value;
  }
  const member = await memberOf();
  if (!member) return fail(401);
  if (!productLiftConfigured()) return fail(503);
  if (limit && (await usedToday(limit.kind, member.id)) >= limit.perDay) return fail(429);
  try {
    const body = await write(member, parsed);
    if (limit) await countToday(limit.kind, member.id);
    return own(body, status);
  } catch (e) {
    return failFor(e);
  }
}

/** A read that is the member's own (their votes): a read's checks, answered no-store. */
export async function guardedMemberRead<T>(
  request: NextRequest,
  read: (member: Member) => Promise<T>,
): Promise<NextResponse> {
  if (!sameOrigin(request)) return fail(403);
  const member = await memberOf();
  if (!member) return fail(401);
  if (!productLiftConfigured()) return fail(503);
  try {
    return own(await read(member));
  } catch (e) {
    return failFor(e);
  }
}
