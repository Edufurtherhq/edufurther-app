import { NextResponse } from 'next/server';
import { pendingOk, problem } from '@/lib/api/mock/respond';
import { mockSealWrap, mockWrapLetterFor } from '@/lib/api/mock/wraps';

/** MOCK of POST /api/v1/wraps/{key}/me/seal (contract v1; PENDING BACKEND; idempotent). ENABLE_MOCK_API=1 only. */
export async function POST(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  if (!mockWrapLetterFor((await params).key)) return problem(404, { title: 'Not Found' });
  return pendingOk('POST /api/v1/wraps/{key}/me/seal', mockSealWrap());
}
