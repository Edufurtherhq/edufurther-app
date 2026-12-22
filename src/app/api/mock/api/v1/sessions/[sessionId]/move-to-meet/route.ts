import { NextResponse } from 'next/server';
import { ok, problem } from '@/lib/api/mock/respond';
import { mockMovedToMeet } from '@/lib/api/mock/movedToMeet';

/**
 * MOCK of POST /api/v1/sessions/{id}/move-to-meet (decision 392): moves the
 * session to Google Meet once and hands back the way in, as /door does. The
 * session read then says it moved. Called by the move route,
 * /sessions/{id}/meet, not by the page. j-14 answers 409
 * `/problems/no-entry-trouble` (`?enter=nomove`). ENABLE_MOCK_API=1 only.
 */
export async function POST(_req: Request, ctx: { params: Promise<{ sessionId: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const { sessionId } = await ctx.params;
  await new Promise((r) => setTimeout(r, 300));
  if (sessionId === 'j-14')
    return problem(409, { type: '/problems/no-entry-trouble', title: 'No entry trouble' });
  mockMovedToMeet.move(sessionId);
  return ok('/api/v1/sessions/{session_id}/move-to-meet', 'post', {
    meeting_url: mockMovedToMeet.link(sessionId),
  });
}
