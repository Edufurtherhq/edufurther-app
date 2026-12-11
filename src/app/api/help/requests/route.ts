import type { NextRequest } from 'next/server';
import { getFeatureRequests } from '@/lib/vendor/productlift/help';
import { fail, gate, run } from '../_lib/respond';

/** GET /api/help/requests?sort=top|new → FeatureRequestList (default: top). */
export async function GET(request: NextRequest) {
  const denied = await gate(request);
  if (denied) return denied;
  const sort = request.nextUrl.searchParams.get('sort') ?? 'top';
  if (sort !== 'top' && sort !== 'new') return fail(400);
  return run(() => getFeatureRequests(sort));
}
