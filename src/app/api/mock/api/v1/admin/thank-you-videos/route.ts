import { NextResponse } from 'next/server';
import { thankYouPage } from '@/lib/api/mock/adminThankYou';
import { ok, problem } from '@/lib/api/mock/respond';

/** MOCK of GET /api/v1/admin/thank-you-videos?status=&limit=&cursor= (decision 372). ENABLE_MOCK_API=1 only. */
export async function GET(req: Request) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  await new Promise((r) => setTimeout(r, 300));
  const p = new URL(req.url).searchParams;
  const body = thankYouPage(p.get('status'), p.get('limit'), p.get('cursor'));
  if (!body) return problem(422, { title: 'Validation failed' });
  return ok('/api/v1/admin/thank-you-videos', 'get', body);
}
