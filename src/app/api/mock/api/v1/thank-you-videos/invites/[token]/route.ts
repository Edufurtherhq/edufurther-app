import { NextResponse } from 'next/server';
import { ok, problem } from '@/lib/api/mock/respond';
import { mockThankYouInvite } from '@/lib/api/mock/thankYou';

/**
 * MOCK of GET /api/v1/thank-you-videos/invites/{token} (decision 372): the tokens are listed in lib/api/mock/thankYou. Any other is
 * a 404. ENABLE_MOCK_API=1 only.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const { token } = await ctx.params;
  await new Promise((r) => setTimeout(r, 160));
  const invite = mockThankYouInvite(token);
  if (!invite) return problem(404, { title: 'Not found' });
  return ok('/api/v1/thank-you-videos/invites/{token}', 'get', invite);
}
