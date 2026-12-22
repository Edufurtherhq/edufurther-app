import type { NextRequest } from 'next/server';
import { enterSession } from '@/lib/api/data/sessionEnter';
import { entryRoute } from '../_entry/entryRoute';

/**
 * `/sessions/{id}/enter`: where Join and Rejoin link to (#207, ADR 0009). It
 * records the arrival on the server, then redirects to the call, so every way
 * of opening the link counts (click, middle-click, "open in new tab", drag),
 * the server's clock decides the window, and the call link never sits in the
 * page. The checks around it are `entryRoute`'s, shared with `/meet`.
 */
export function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return entryRoute(request, ctx, 'session_enter', enterSession);
}
