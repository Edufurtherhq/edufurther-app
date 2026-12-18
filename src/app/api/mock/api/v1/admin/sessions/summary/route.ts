import { NextResponse } from 'next/server';
import { mockSessionsSummary } from '@/lib/api/mock/adminSessions';
import { ok, problem } from '@/lib/api/mock/respond';

/** MOCK of GET /api/v1/admin/sessions/summary?q&date_from&date_to (decision 388). ENABLE_MOCK_API=1 only. */
export async function GET(req: Request) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  await new Promise((r) => setTimeout(r, 200));
  const body = mockSessionsSummary(new URL(req.url).searchParams);
  if (!body) return problem(422, { title: 'Validation failed' });
  return ok('/api/v1/admin/sessions/summary', 'get', body);
}
