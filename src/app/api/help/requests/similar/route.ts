import type { NextRequest } from 'next/server';
import { HELP_SEARCH_MAX } from '@/lib/config/help';
import { SIMILAR_MIN, cleanTitle, similarRequests } from '@/lib/vendor/productlift/requests';
import { fail, gate, run } from '../../_lib/respond';

/** GET /api/help/requests/similar?q= → FeatureRequestSimilar, while a title is typed. */
export async function GET(request: NextRequest) {
  const denied = await gate(request);
  if (denied) return denied;
  const q = cleanTitle(request.nextUrl.searchParams.get('q')).slice(0, HELP_SEARCH_MAX);
  if (q.length < SIMILAR_MIN) return fail(400);
  return run(() => similarRequests(q));
}
