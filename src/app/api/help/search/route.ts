import type { NextRequest } from 'next/server';
import { HELP_SEARCH_MAX, HELP_SEARCH_MIN } from '@/lib/config/help';
import { searchHelp } from '@/lib/vendor/productlift/help';
import { fail, gate, roleParam, run } from '../_lib/respond';

/**
 * GET /api/help/search?q=&role=mentee|mentor → HelpSearch. The query is
 * 2–100 characters; it is never logged here (analytics records only its
 * length and the result count, never the text).
 */
export async function GET(request: NextRequest) {
  const denied = await gate(request);
  if (denied) return denied;
  const role = roleParam(request);
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim().replace(/\s+/g, ' ');
  if (!role || q.length < HELP_SEARCH_MIN || q.length > HELP_SEARCH_MAX) return fail(400);
  return run(() => searchHelp(q, role));
}
