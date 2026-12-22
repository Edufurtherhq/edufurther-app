import type { NextRequest } from 'next/server';
import { moveSessionToMeet } from '@/lib/api/data/sessionEnter';
import { entryRoute } from '../_entry/entryRoute';

/**
 * `/sessions/{id}/meet`: Move to Google Meet (decision 392), a plain new-tab
 * link from the session page and the call page. It moves the session, records
 * the arrival with `/join`, then redirects to the Meet; refused, back to the
 * page with `?enter=` saying why. The same guards as `/enter` (`entryRoute`):
 * never on a prefetch or a cross-site request, and never as a previewed user.
 */
export function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return entryRoute(request, ctx, 'session_move', moveSessionToMeet);
}
