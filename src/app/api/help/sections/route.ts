import type { NextRequest } from 'next/server';
import { getHelpIndex } from '@/lib/vendor/productlift/help';
import { fail, gate, roleParam, run } from '../_lib/respond';

/** GET /api/help/sections?role=mentee|mentor → HelpIndex: the sections and articles for that role. */
export async function GET(request: NextRequest) {
  const denied = await gate(request);
  if (denied) return denied;
  const role = roleParam(request);
  if (!role) return fail(400);
  return run(() => getHelpIndex(role));
}
