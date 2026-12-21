import { NextResponse } from 'next/server';
import { pendingOk, problem, type ProblemBody } from '@/lib/api/mock/respond';

/**
 * MOCK (PENDING BACKEND) of POST /api/v1/sessions/{id}/call-token: a Daily
 * room and a meeting token for the call page (ADR 0016). j-8 answers as a
 * late first arrival, j-9 as a room that isn't open, j-10 as a session that
 * isn't on EduFurther video, j-11 as not one of theirs (404) and j-12 as a
 * server error (500). The room is not a real one, so Daily itself
 * reports it (the page's "The call didn’t load"). ENABLE_MOCK_API=1 only.
 */
const REFUSALS: Record<string, ProblemBody> = {
  'j-8': { type: '/problems/join-window-closed', title: 'Join window closed' },
  'j-9': { type: '/problems/room-not-open', title: 'Room not open' },
  'j-10': { type: '/problems/not-daily', title: 'Not a Daily session' },
};

export async function POST(_req: Request, ctx: { params: Promise<{ sessionId: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const { sessionId } = await ctx.params;
  await new Promise((r) => setTimeout(r, 200));
  if (Object.hasOwn(REFUSALS, sessionId)) return problem(409, REFUSALS[sessionId]);
  if (sessionId === 'j-11') return problem(404, { title: 'Not found' });
  if (sessionId === 'j-12') return problem(500, { title: 'Internal server error' });
  return pendingOk('POST /api/v1/sessions/{session_id}/call-token', {
    room_url: `https://edufurther.daily.co/mock-${encodeURIComponent(sessionId)}`,
    meeting_token: 'mock-meeting-token',
    expires_at: new Date(Date.now() + 60 * 60_000).toISOString(),
  });
}
