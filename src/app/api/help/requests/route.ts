import type { NextRequest } from 'next/server';
import { getFeatureRequests } from '@/lib/vendor/productlift/help';
import {
  DAILY_LIMITS,
  TITLE_MIN,
  cleanDetails,
  cleanTitle,
  createRequest,
} from '@/lib/vendor/productlift/requests';
import { fail, gate, run } from '../_lib/respond';
import { guardedWrite } from '../_lib/write';

/** GET /api/help/requests?sort=top|new → FeatureRequestList (default: top). */
export async function GET(request: NextRequest) {
  const denied = await gate(request);
  if (denied) return denied;
  const sort = request.nextUrl.searchParams.get('sort') ?? 'top';
  if (sort !== 'top' && sort !== 'new') return fail(400);
  return run(() => getFeatureRequests(sort));
}

/**
 * POST /api/help/requests `{ title, details }` → 201 the new request, with
 * `pending` when the team checks it before it shows. Five a day per member.
 */
export async function POST(request: NextRequest) {
  return guardedWrite(
    request,
    {
      input: (body) => {
        const title = cleanTitle(body.title);
        return title.length >= TITLE_MIN ? { title, details: cleanDetails(body.details) } : null;
      },
      limit: { kind: 'request', perDay: DAILY_LIMITS.request },
      status: 201,
    },
    (member, { title, details }) => createRequest(member, title, details),
  );
}
