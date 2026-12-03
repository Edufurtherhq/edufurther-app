import { NextResponse } from 'next/server';
import { thankYouPlayback } from '@/lib/api/mock/adminThankYou';
import { ok, problem } from '@/lib/api/mock/respond';

type Ctx = { params: Promise<{ inviteId: string }> };

/** MOCK of GET /api/v1/admin/thank-you-videos/{invite_id}/playback: a `mock-` id, never the host. */
export async function GET(_req: Request, ctx: Ctx) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const { inviteId } = await ctx.params;
  await new Promise((r) => setTimeout(r, 250));
  const body = thankYouPlayback(inviteId);
  if (!body) return problem(404);
  return ok('/api/v1/admin/thank-you-videos/{invite_id}/playback', 'get', body);
}
