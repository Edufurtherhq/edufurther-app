import type { NextRequest } from 'next/server';
import { isPostKey } from '@/lib/vendor/productlift/client';
import { getHelpArticle } from '@/lib/vendor/productlift/help';
import { fail, gate, roleParam, run } from '../../_lib/respond';

/**
 * GET /api/help/articles/{key}?role=mentee|mentor → HelpArticle, its body
 * sanitised. 404 for an article this role doesn't see.
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ key: string }> }) {
  const denied = await gate(request);
  if (denied) return denied;
  const { key } = await ctx.params;
  const role = roleParam(request);
  if (!role) return fail(400);
  if (!isPostKey(key)) return fail(404);
  return run(() => getHelpArticle(key, role));
}
