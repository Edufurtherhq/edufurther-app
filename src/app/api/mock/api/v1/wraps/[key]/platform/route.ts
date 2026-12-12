import { NextResponse } from 'next/server';
import { ok, problem } from '@/lib/api/mock/respond';
import {
  MOCK_PLATFORM_KEY,
  mockPlatformOn,
  platformWrapFixture,
} from '@/lib/api/mock/platformWrap';

/**
 * MOCK of GET /api/v1/wraps/{key}/platform (PRD 32 PR 7): the signed-in read;
 * 404 for any other key or with `MOCK_WRAP=off`. ENABLE_MOCK_API=1 only.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  if (!mockPlatformOn() || (await params).key !== MOCK_PLATFORM_KEY)
    return problem(404, { title: 'Not Found' });
  await new Promise((r) => setTimeout(r, 250));
  return ok('/api/v1/wraps/{key}/platform', 'get', platformWrapFixture(), {
    headers: { 'cache-control': 'private, no-store' },
  });
}
