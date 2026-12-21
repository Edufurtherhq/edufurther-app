import { NextResponse } from 'next/server';
import { problem } from '@/lib/api/mock/respond';
import { CALL_REASONS, type CallOutcome } from '@/types/sessionCall';

/**
 * MOCK (PENDING BACKEND) of POST /api/v1/sessions/{id}/call-report: the call
 * page's outcome report (ADR 0016). Records nothing; 204, as the backend
 * will, or 422 for an outcome or reason code outside the contract (a failure
 * carries its code). ENABLE_MOCK_API=1 only.
 */
const OUTCOMES: readonly CallOutcome[] = ['joined', 'join_error', 'load_failed', 'left'];
const FAILURES: readonly CallOutcome[] = ['join_error', 'load_failed'];

function valid(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const { outcome, type } = body as { outcome?: unknown; type?: unknown };
  if (!OUTCOMES.includes(outcome as CallOutcome)) return false;
  if (type === undefined) return !FAILURES.includes(outcome as CallOutcome);
  return (CALL_REASONS as readonly unknown[]).includes(type);
}

export async function POST(req: Request) {
  if (process.env.ENABLE_MOCK_API !== '1') return new NextResponse(null, { status: 404 });
  const body: unknown = await req.json().catch(() => null);
  if (!valid(body)) return problem(422, { title: 'Invalid call report' });
  return new NextResponse(null, { status: 204 });
}
