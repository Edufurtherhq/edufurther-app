import type { NextRequest } from 'next/server';
import { isPostKey } from '@/lib/vendor/productlift/client';
import { setVote } from '@/lib/vendor/productlift/requests';
import { fail } from '../../../_lib/respond';
import { guardedWrite } from '../../../_lib/write';

type Ctx = { params: Promise<{ key: string }> };

async function voteAs(request: NextRequest, ctx: Ctx, voted: boolean) {
  const { key } = await ctx.params;
  if (!isPostKey(key)) return fail(404);
  return guardedWrite(request, {}, (member) => setVote(member, key, voted));
}

/** PUT /api/help/requests/{key}/vote → FeatureRequestVote. Voting twice is fine. */
export function PUT(request: NextRequest, ctx: Ctx) {
  return voteAs(request, ctx, true);
}

/** DELETE /api/help/requests/{key}/vote → FeatureRequestVote. Taking back none is fine. */
export function DELETE(request: NextRequest, ctx: Ctx) {
  return voteAs(request, ctx, false);
}
