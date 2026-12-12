import { NextResponse } from 'next/server';
import { ok, problem } from '@/lib/api/mock/respond';
import type { WireWrapLetter } from '@/lib/api/data/wrapsWire';
import { mockWrapLetterFor } from '@/lib/api/mock/wraps';

/**
 * MOCK of GET /api/v1/wraps/{key}/me (PRD 32, contract v1; shipped in BE #788):
 * the `MOCK_WRAP` mentor's letter with the saved state; 404 for any other
 * key or with `MOCK_WRAP=off`. ENABLE_MOCK_API=1 only.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const letter = mockWrapLetterFor((await params).key);
  if (!letter) return problem(404, { title: 'Not Found' });
  await new Promise((r) => setTimeout(r, 250));
  // A v2 letter's content may hold a null archetype, which the spec doesn't
  // allow until the backend PR lands (the v2 shapes are hand-written).
  return ok('/api/v1/wraps/{key}/me', 'get', letter as WireWrapLetter);
}
