import type { NextRequest } from 'next/server';
import { getWhatsNew } from '@/lib/vendor/productlift/help';
import { fail, gate, roleParam, run } from '../_lib/respond';

/**
 * GET /api/help/whats-new?role=mentee|mentor → WhatsNew: the role's changelog
 * newest first, and the roadmap lanes.
 */
export async function GET(request: NextRequest) {
  const denied = await gate(request);
  if (denied) return denied;
  const role = roleParam(request);
  if (!role) return fail(400);
  return run(() => getWhatsNew(role));
}
