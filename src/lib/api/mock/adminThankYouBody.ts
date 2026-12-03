import { REVIEW_REASON_MAX } from '@/lib/api/data/thankYouReview';

/**
 * `ThankYouReviewWrite`, as the backend reads it: no body, or `{ reason }`
 * alone (any other key is a 422), trimmed, blank as null, at most 1000.
 * `false` is the 422.
 */
export async function reviewReason(req: Request): Promise<string | null | false> {
  const text = await req.text();
  if (!text.trim()) return null;
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return false;
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  const keys = Object.keys(body);
  if (keys.some((k) => k !== 'reason')) return false;
  const reason = (body as { reason?: unknown }).reason;
  if (reason === undefined || reason === null) return null;
  if (typeof reason !== 'string' || reason.length > REVIEW_REASON_MAX) return false;
  return reason.trim() || null;
}
