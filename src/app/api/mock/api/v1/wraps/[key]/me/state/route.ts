import { NextResponse } from 'next/server';
import type { WireWrapStatePatch } from '@/lib/api/data/pendingWraps';
import { pendingOk, problem } from '@/lib/api/mock/respond';
import { mockPatchWrapState, mockWrapLetterFor } from '@/lib/api/mock/wraps';

/** MOCK of PATCH /api/v1/wraps/{key}/me/state (contract v1; PENDING BACKEND). ENABLE_MOCK_API=1 only. */
export async function PATCH(req: Request, { params }: { params: Promise<{ key: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  if (!mockWrapLetterFor((await params).key)) return problem(404, { title: 'Not Found' });
  const body = (await req.json().catch(() => ({}))) as WireWrapStatePatch;
  return pendingOk('PATCH /api/v1/wraps/{key}/me/state', mockPatchWrapState(body));
}
