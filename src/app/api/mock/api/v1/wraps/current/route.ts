import { NextResponse } from 'next/server';
import { ok } from '@/lib/api/mock/respond';
import {
  mockWrapLetter,
  mockWrapMentor,
  mockWrapState,
  wrapsCurrentFixture,
} from '@/lib/api/mock/wraps';

/**
 * MOCK of GET /api/v1/wraps/current (PRD 32, contract v1; shipped in BE #788).
 * `MOCK_WRAP=off`: no editions, as with the switch off. ENABLE_MOCK_API=1 only.
 */
export async function GET() {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const who = mockWrapMentor();
  const letters = who ? [{ ...mockWrapLetter(who), state: mockWrapState() }] : [];
  await new Promise((r) => setTimeout(r, 150));
  return ok('/api/v1/wraps/current', 'get', wrapsCurrentFixture(letters));
}
