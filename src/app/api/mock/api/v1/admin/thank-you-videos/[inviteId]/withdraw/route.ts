import { NextResponse } from 'next/server';
import { withdrawThankYou } from '@/lib/api/mock/adminThankYou';
import { ok, problem } from '@/lib/api/mock/respond';

type Ctx = { params: Promise<{ inviteId: string }> };

/** MOCK of POST /api/v1/admin/thank-you-videos/{invite_id}/withdraw: idempotent; the mock's HOST row is the host's 502. */
export async function POST(_req: Request, ctx: Ctx) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const { inviteId } = await ctx.params;
  await new Promise((r) => setTimeout(r, 400));
  const out = withdrawThankYou(inviteId);
  if (!out.ok) return problem(out.status, out.problem);
  return ok('/api/v1/admin/thank-you-videos/{invite_id}/withdraw', 'post', out.body);
}
