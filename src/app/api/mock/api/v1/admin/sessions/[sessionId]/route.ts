import { NextResponse } from 'next/server';
import { mockSessionDetail } from '@/lib/api/mock/adminSessions';
import { ok, problem } from '@/lib/api/mock/respond';

/** MOCK of GET /api/v1/admin/sessions/{session_id} (backend #851). ENABLE_MOCK_API=1 only. */
export async function GET(_req: Request, ctx: { params: Promise<{ sessionId: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const { sessionId } = await ctx.params;
  await new Promise((r) => setTimeout(r, 250));
  const body = mockSessionDetail(sessionId);
  if (!body) return problem(404, { title: 'Not found' });
  return ok('/api/v1/admin/sessions/{session_id}', 'get', body);
}
