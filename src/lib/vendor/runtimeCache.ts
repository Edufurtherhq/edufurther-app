import 'server-only';
import { getCache } from '@vercel/functions';

/**
 * Vercel's Runtime Cache (the only importer of @vercel/functions): a small
 * key-value store shared by the functions of one region, in memory when not
 * on Vercel (local dev, tests). Used for per-member daily write limits, and
 * for which feature requests a member voted for (ProductLift has no read for
 * that; asking each request's voter list would spend its 60-a-minute limit).
 *
 * Limits here are soft: per region, a read then a write (two requests at the
 * same instant can both pass), and a cache that fails lets the write through
 * rather than blocking a member. They stop a runaway script or a stuck
 * button, not a determined abuser; ProductLift's moderation is the backstop.
 */

const cache = () => getCache({ namespace: 'ef-limits' });

/** UTC day: every member's day resets at the same moment. */
const dayOf = (now: Date) => now.toISOString().slice(0, 10);

const keyOf = (kind: string, memberId: string, now: Date) => `${kind}:${memberId}:${dayOf(now)}`;

/** How many `kind` writes this member made today (0 when unknown). */
export async function usedToday(kind: string, memberId: string, now = new Date()): Promise<number> {
  try {
    const v = await cache().get(keyOf(kind, memberId, now));
    return typeof v === 'number' && Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}

/** Counts one `kind` write for this member today. Never throws. */
export async function countToday(kind: string, memberId: string, now = new Date()): Promise<void> {
  try {
    const used = await usedToday(kind, memberId, now);
    // Two days: the key outlives its day wherever a region's clock is.
    await cache().set(keyOf(kind, memberId, now), used + 1, { ttl: 2 * 24 * 60 * 60, name: '' });
  } catch {
    // A count that didn't save lets one more through; never fails the write.
  }
}

// ---- What a member voted for -------------------------------------------------

/** A member's votes are kept this long after their last vote. */
const VOTES_TTL = 90 * 24 * 60 * 60;

const votesKey = (memberId: string) => `voted:${memberId}`;

/**
 * The request keys this member voted for, as our own vote writes recorded
 * them, or null when nothing is recorded (never voted here, or the region's
 * cache dropped it). Never throws.
 */
export async function votedFor(memberId: string): Promise<string[] | null> {
  try {
    const v = await cache().get(votesKey(memberId));
    return Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string') : null;
  } catch {
    return null;
  }
}

/** Records a vote cast (or taken back) on `requestKey`. Never throws. */
export async function recordVote(memberId: string, requestKey: string, voted: boolean) {
  try {
    const keys = new Set((await votedFor(memberId)) ?? []);
    if (voted) keys.add(requestKey);
    else keys.delete(requestKey);
    await cache().set(votesKey(memberId), [...keys], { ttl: VOTES_TTL, name: '' });
  } catch {
    // Unrecorded: the request's own page reads its voter list and puts it back.
  }
}

// ---- Comments on each feature request --------------------------------------------

/**
 * How many comments each request has, as its own page last counted them (and
 * our comment writes since). ProductLift's comments_count can stay 0 after a
 * comment is posted (staging, 2026-12-11), and reading every row's comments
 * would spend its 60-a-minute limit, so the list shows the larger of the two.
 * One entry per request, so two requests' counts never overwrite each other.
 */
const commentsKey = (requestKey: string) => `comment-count:${requestKey}`;

/** A month: a request nobody opens for that long falls back to ProductLift's count. */
const COMMENTS_TTL = 30 * 24 * 60 * 60;

async function commentCount(requestKey: string): Promise<number | undefined> {
  const v = await cache().get(commentsKey(requestKey));
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

/**
 * These requests' recorded comment counts, read in parallel (cache reads, no
 * ProductLift call); one with none recorded is left out. Never throws.
 */
export async function commentCounts(requestKeys: string[]): Promise<Record<string, number>> {
  const read = await Promise.all(requestKeys.map((k) => commentCount(k).catch(() => undefined)));
  const counts: Record<string, number> = {};
  requestKeys.forEach((k, i) => {
    if (read[i] !== undefined) counts[k] = read[i];
  });
  return counts;
}

/**
 * Records a request's comment count: `count` as counted, or worked out from
 * the recorded one (undefined: none recorded; returning undefined writes
 * nothing). An unchanged count writes nothing. Never throws.
 */
export async function recordCommentCount(
  requestKey: string,
  count: number | ((recorded: number | undefined) => number | undefined),
) {
  try {
    const recorded = await commentCount(requestKey);
    const next = typeof count === 'function' ? count(recorded) : count;
    if (next === undefined || next === recorded) return;
    await cache().set(commentsKey(requestKey), next, { ttl: COMMENTS_TTL, name: '' });
  } catch {
    // Unrecorded: the list shows ProductLift's count until the page counts again.
  }
}
