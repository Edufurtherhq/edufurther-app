import { NextResponse } from 'next/server';
import { mockSessionsPage } from '@/lib/api/mock/adminSessions';
import { ok, problem } from '@/lib/api/mock/respond';

/** MOCK of GET /api/v1/admin/sessions?q&status&date_from&date_to&sort&limit&cursor (decision 388). ENABLE_MOCK_API=1 only. */
export async function GET(req: Request) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  await new Promise((r) => setTimeout(r, 300));
  const body = mockSessionsPage(new URL(req.url).searchParams);
  if (!body) return problem(422, { title: 'Validation failed' });
  return ok('/api/v1/admin/sessions', 'get', body);
}
