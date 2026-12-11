import type { NextRequest } from 'next/server';
import { isPostKey } from '@/lib/vendor/productlift/client';
import { setVote } from '@/lib/vendor/productlift/requests';
import { fail, roleParam } from '../../../_lib/respond';
import { guardedWrite } from '../../../_lib/write';

type Ctx = { params: Promise<{ key: string }> };

async function voteAs(request: NextRequest, ctx: Ctx, voted: boolean) {
  const { key } = await ctx.params;
  const role = roleParam(request);
  if (!role) return fail(400);
  if (!isPostKey(key)) return fail(404);
  return guardedWrite(request, {}, (member) => setVote(member, key, voted, role));
}

/** PUT /api/help/requests/{key}/vote?role= → FeatureRequestVote. Voting twice is fine. */
export function PUT(request: NextRequest, ctx: Ctx) {
  return voteAs(request, ctx, true);
}

/** DELETE /api/help/requests/{key}/vote?role= → FeatureRequestVote. Taking back none is fine. */
export function DELETE(request: NextRequest, ctx: Ctx) {
  return voteAs(request, ctx, false);
}
