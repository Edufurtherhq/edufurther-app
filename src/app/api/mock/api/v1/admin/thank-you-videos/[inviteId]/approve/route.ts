import { NextResponse } from 'next/server';
import { reviewThankYou } from '@/lib/api/mock/adminThankYou';
import { reviewReason } from '@/lib/api/mock/adminThankYouBody';
import { ok, problem } from '@/lib/api/mock/respond';

type Ctx = { params: Promise<{ inviteId: string }> };

/** MOCK of POST /api/v1/admin/thank-you-videos/{invite_id}/approve, optional body `{ reason }`. */
export async function POST(req: Request, ctx: Ctx) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const { inviteId } = await ctx.params;
  const reason = await reviewReason(req);
  if (reason === false) return problem(422, { title: 'Validation failed' });
  await new Promise((r) => setTimeout(r, 400));
  const out = reviewThankYou(inviteId, 'approved', reason);
  if (!out.ok) return problem(out.status, out.problem);
  return ok('/api/v1/admin/thank-you-videos/{invite_id}/approve', 'post', out.body);
}
