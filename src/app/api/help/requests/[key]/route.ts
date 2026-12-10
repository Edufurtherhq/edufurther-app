import type { NextRequest } from 'next/server';
import { isPostKey } from '@/lib/vendor/productlift/client';
import { getFeatureRequest } from '@/lib/vendor/productlift/help';
import { fail, gate, run } from '../../_lib/respond';

/**
 * GET /api/help/requests/{key} → FeatureRequestDetail, with its comments.
 * 404 for a request the staging rule hides here.
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ key: string }> }) {
  const denied = await gate(request);
  if (denied) return denied;
  const { key } = await ctx.params;
  if (!isPostKey(key)) return fail(404);
  return run(() => getFeatureRequest(key));
}
