import type { NextRequest } from 'next/server';
import { isPostKey } from '@/lib/vendor/productlift/client';
import {
  COMMENT_MIN,
  DAILY_LIMITS,
  addComment,
  cleanComment,
} from '@/lib/vendor/productlift/requests';
import { fail, roleParam } from '../../../_lib/respond';
import { guardedWrite } from '../../../_lib/write';

/**
 * POST /api/help/requests/{key}/comments?role= `{ body }` → 201
 * FeatureRequestComment, on a request this role sees. 30 a day.
 */
export async function POST(request: NextRequest, ctx: { params: Promise<{ key: string }> }) {
  const { key } = await ctx.params;
  const role = roleParam(request);
  if (!role) return fail(400);
  if (!isPostKey(key)) return fail(404);
  return guardedWrite(
    request,
    {
      input: (body) => {
        const text = cleanComment(body.body);
        return text.length >= COMMENT_MIN ? text : null;
      },
      limit: { kind: 'comment', perDay: DAILY_LIMITS.comment },
      status: 201,
    },
    (member, text) => addComment(member, key, text, role),
  );
}
