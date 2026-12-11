import type { NextRequest } from 'next/server';
import { isPostKey } from '@/lib/vendor/productlift/client';
import { myVotes, votedOn } from '@/lib/vendor/productlift/requests';
import { fail, roleParam, sameOrigin } from '../../_lib/respond';
import { guardedMemberRead } from '../../_lib/write';

/**
 * The member's votes. No `key`: every request they voted for, from our own
 * record of their votes (no ProductLift call). `key`: that one request,
 * checked against its voter list, `{ keys: [key] }` or `{ keys: [] }`; it
 * needs `role`, as the request's own page does.
 */
export function GET(request: NextRequest) {
  if (!sameOrigin(request)) return fail(403);
  const key = request.nextUrl.searchParams.get('key');
  if (key === null) return guardedMemberRead(request, (member) => myVotes(member));
  const role = roleParam(request);
  if (!isPostKey(key) || !role) return fail(400);
  return guardedMemberRead(request, async (member) => {
    const { voted } = await votedOn(member, key, role);
    return { keys: voted ? [key] : [] };
  });
}
