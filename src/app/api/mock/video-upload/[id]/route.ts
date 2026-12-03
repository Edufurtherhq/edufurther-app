import { NextResponse } from 'next/server';
import { mockThankYouUploaded } from '@/lib/api/mock/thankYou';

/**
 * MOCK of the video host's direct-upload URL (Mux): takes the PUT, keeps
 * nothing of the bytes, and marks the invite uploaded (it reads as uploaded a
 * few seconds later, as the host processes). ENABLE_MOCK_API=1 only.
 */
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const { id } = await ctx.params;
  await req.arrayBuffer().catch(() => null);
  if (!mockThankYouUploaded(id)) return new NextResponse(null, { status: 404 });
  return new NextResponse(null, { status: 200 });
}
