import { NextResponse } from 'next/server';
import { ok, problem } from '@/lib/api/mock/respond';
import { mockGoalsBody, mockPutWrapGoals, mockWrapLetterFor } from '@/lib/api/mock/wraps';

/**
 * MOCK of PUT /api/v1/wraps/{key}/me/goals (contract v1; shipped in BE #788):
 * 422 outside the limits, as the backend. ENABLE_MOCK_API=1 only.
 */
export async function PUT(req: Request, { params }: { params: Promise<{ key: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const letter = mockWrapLetterFor((await params).key);
  if (!letter) return problem(404, { title: 'Not Found' });
  const goals = mockGoalsBody(await req.json().catch(() => null));
  if (!goals) return problem(422, { title: 'Unprocessable Content' });
  await new Promise((r) => setTimeout(r, 200));
  return ok(
    '/api/v1/wraps/{key}/me/goals',
    'put',
    mockPutWrapGoals(goals, letter.mentor.first_name),
  );
}
