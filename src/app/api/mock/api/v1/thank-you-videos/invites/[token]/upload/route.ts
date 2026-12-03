import { NextResponse } from 'next/server';
import { pendingOk, problem } from '@/lib/api/mock/respond';
import { mockThankYouStart } from '@/lib/api/mock/thankYou';

/**
 * MOCK of POST /api/v1/thank-you-videos/invites/{token}/upload (PENDING
 * BACKEND, decision 372): consent required, then an upload URL. The mock's
 * URL is its own PUT target (api/mock/video-upload), so the whole flow runs
 * locally; the real one is Mux's. ENABLE_MOCK_API=1 only.
 */
export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const { token } = await ctx.params;
  await new Promise((r) => setTimeout(r, 300));
  const body = (await req.json().catch(() => null)) as {
    consent?: unknown;
    consent_version?: unknown;
  } | null;
  if (body?.consent !== true || typeof body.consent_version !== 'string' || !body.consent_version)
    return problem(422, { title: 'Consent required' });
  const start = mockThankYouStart(token);
  if (!start) return problem(404, { title: 'Not found' });
  if (start === 'taken')
    return problem(409, { type: '/problems/video-already-received', title: 'Already received' });
  if (start === 'limited')
    return problem(
      429,
      { type: '/problems/rate-limited', title: 'Too many requests' },
      {
        headers: { 'Retry-After': '600' },
      },
    );
  if (start === 'hostfail') return problem(502, { title: 'Bad gateway' });
  if (start === 'down')
    return problem(503, { type: '/problems/video-upload-unavailable', title: 'Unavailable' });
  const origin = new URL(req.url).origin;
  return pendingOk('POST /api/v1/thank-you-videos/invites/{token}/upload', {
    upload_url: `${origin}/api/mock/video-upload/${encodeURIComponent(token)}`,
  });
}
