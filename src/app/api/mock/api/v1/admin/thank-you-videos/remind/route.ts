import { NextResponse } from 'next/server';
import { remindThankYou } from '@/lib/api/mock/adminThankYou';
import { pendingOk, problem } from '@/lib/api/mock/respond';

/** `{ invite_ids }`: 1..N strings; anything else is the 422 (null). */
async function inviteIds(req: Request): Promise<string[] | null> {
  try {
    const body = (await req.json()) as { invite_ids?: unknown };
    const ids = body?.invite_ids;
    if (!Array.isArray(ids) || ids.length === 0) return null;
    return ids.every((i) => typeof i === 'string') ? (ids as string[]) : null;
  } catch {
    return null;
  }
}

/**
 * MOCK of POST /api/v1/admin/thank-you-videos/remind (backend #759, PENDING
 * BACKEND). ENABLE_MOCK_API=1 only. A send takes a second and a half, Lola's
 * 20 seconds; one with Ife is the 503 `/problems/reminders-unavailable`.
 */
export async function POST(req: Request) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const ids = await inviteIds(req);
  if (!ids) return problem(422, { title: 'Validation failed' });
  const out = remindThankYou(ids);
  await new Promise((r) => setTimeout(r, out.slow ? 20_000 : 1_500));
  if (out.off)
    return problem(503, {
      type: '/problems/reminders-unavailable',
      title: 'Reminders are unavailable',
    });
  return pendingOk('POST /api/v1/admin/thank-you-videos/remind', out.body);
}
