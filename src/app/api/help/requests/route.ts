import type { NextRequest } from 'next/server';
import { getFeatureRequests } from '@/lib/vendor/productlift/help';
import {
  DAILY_LIMITS,
  TITLE_MIN,
  cleanDetails,
  cleanTitle,
  createRequest,
} from '@/lib/vendor/productlift/requests';
import { requestChoice } from '@/lib/config/help';
import { fail, gate, roleParam, run } from '../_lib/respond';
import { guardedWrite } from '../_lib/write';

/**
 * GET /api/help/requests?sort=top|new&role=mentee|mentor → FeatureRequestList
 * (default: top): the requests tagged for that role or both.
 */
export async function GET(request: NextRequest) {
  const denied = await gate(request);
  if (denied) return denied;
  const sort = request.nextUrl.searchParams.get('sort') ?? 'top';
  const role = roleParam(request);
  if ((sort !== 'top' && sort !== 'new') || !role) return fail(400);
  return run(() => getFeatureRequests(sort, role));
}

/**
 * POST /api/help/requests?role= `{ title, details, type, area }` → 201 the new
 * request, with `pending` when the team checks it before it shows. The type
 * and area must be ones the form offers this role. Five a day per member.
 */
export async function POST(request: NextRequest) {
  const role = roleParam(request);
  return guardedWrite(
    request,
    {
      input: (body) => {
        const title = cleanTitle(body.title);
        const choice = role && requestChoice(role, body.type, body.area);
        return title.length >= TITLE_MIN && role && choice
          ? { title, details: cleanDetails(body.details), role, ...choice }
          : null;
      },
      limit: { kind: 'request', perDay: DAILY_LIMITS.request },
      status: 201,
    },
    (member, input) => createRequest(member, input),
  );
}
