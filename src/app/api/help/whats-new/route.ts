import type { NextRequest } from 'next/server';
import { getWhatsNew } from '@/lib/vendor/productlift/help';
import { gate, run } from '../_lib/respond';

/** GET /api/help/whats-new → WhatsNew: the changelog newest first, and the roadmap lanes. */
export async function GET(request: NextRequest) {
  return (await gate(request)) ?? run(() => getWhatsNew());
}
