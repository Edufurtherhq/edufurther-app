import { NextResponse } from 'next/server';
import { ok, problem } from '@/lib/api/mock/respond';
import {
  MOCK_PLATFORM_YEAR,
  mockPlatformOn,
  mockPublicBusy,
  publicPlatformWrapFixture,
} from '@/lib/api/mock/platformWrap';

/**
 * MOCK of GET /api/v1/wraps/public/{year} (PRD 32 PR 7): anyone's read; 404
 * for any other year or with `MOCK_WRAP=off`; `MOCK_PLATFORM_WRAP=busy`
 * answers 429 with Retry-After. ENABLE_MOCK_API=1 only.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ year: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  if (mockPublicBusy())
    return problem(429, { title: 'Too Many Requests' }, { headers: { 'Retry-After': '20' } });
  if (!mockPlatformOn() || Number((await params).year) !== MOCK_PLATFORM_YEAR)
    return problem(404, { title: 'Not Found' });
  await new Promise((r) => setTimeout(r, 250));
  return ok('/api/v1/wraps/public/{year}', 'get', publicPlatformWrapFixture(), {
    headers: { 'cache-control': 'public, max-age=300' },
  });
}
