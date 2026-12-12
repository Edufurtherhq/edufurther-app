import { NextResponse } from 'next/server';
import type { WireWrapsCurrent } from '@/lib/api/data/wrapsWire';
import { ok } from '@/lib/api/mock/respond';
import {
  mockWrapLetter,
  mockWrapMentor,
  mockWrapState,
  wrapsCurrentFixture,
} from '@/lib/api/mock/wraps';
import { platformEditionFixture } from '@/lib/api/mock/platformWrap';

/**
 * MOCK of GET /api/v1/wraps/current (PRD 32, contract v1; shipped in BE #788).
 * With the Platform wrap's edition. `MOCK_WRAP=off`: no editions, as with the switch off. ENABLE_MOCK_API=1 only.
 */
export async function GET() {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const who = mockWrapMentor();
  const letters = who ? [{ ...mockWrapLetter(who), state: mockWrapState() }] : [];
  await new Promise((r) => setTimeout(r, 150));
  const current = wrapsCurrentFixture(letters);
  // The Platform wrap is listed beside the letter while the mock's wrap is on.
  if (who) current.editions.push(platformEditionFixture());
  // The v2 banner (a key, nulls with no archetype) isn't in the spec until
  // backend #794 lands (the v2 shapes are hand-written).
  return ok('/api/v1/wraps/current', 'get', current as WireWrapsCurrent);
}
