import type { NextRequest } from 'next/server';
import { isPostKey } from '@/lib/vendor/productlift/client';
import { getFeatureRequest } from '@/lib/vendor/productlift/help';
import { fail, gate, roleParam, run } from '../../_lib/respond';

/**
 * GET /api/help/requests/{key}?role= → FeatureRequestDetail, with its comments.
 * 404 for a request this role doesn't see, or the staging rule hides here.
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ key: string }> }) {
  const denied = await gate(request);
  if (denied) return denied;
  const { key } = await ctx.params;
  const role = roleParam(request);
  if (!role) return fail(400);
  if (!isPostKey(key)) return fail(404);
  return run(() => getFeatureRequest(key, role));
}
