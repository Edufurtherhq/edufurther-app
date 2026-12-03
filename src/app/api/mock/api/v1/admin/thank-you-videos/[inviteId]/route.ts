import { NextResponse } from 'next/server';
import { thankYouVideo } from '@/lib/api/mock/adminThankYou';
import { pendingOk, problem } from '@/lib/api/mock/respond';

type Ctx = { params: Promise<{ inviteId: string }> };

/** MOCK of GET /api/v1/admin/thank-you-videos/{invite_id}: one row, for a deep link. */
export async function GET(_req: Request, ctx: Ctx) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const { inviteId } = await ctx.params;
  const body = thankYouVideo(inviteId);
  if (!body) return problem(404);
  return pendingOk('GET /api/v1/admin/thank-you-videos/{invite_id}', body);
}
