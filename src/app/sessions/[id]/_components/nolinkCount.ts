import { isPreviewing } from '@/lib/api/data/previewStore';

/**
 * How many times `/enter` has come back with "no way in" (`?enter=nolink`)
 * for one session, on this device.
 *
 * Why it's stored: each nolink lands in a new tab (Join opens one), so a count
 * kept in page state never reaches 2. localStorage, not sessionStorage: a
 * `noopener` tab doesn't inherit sessionStorage. A count and a time only, no
 * personal data, keyed by the session's opaque id; gone after NOLINK_TTL_MS.
 * Storage that is missing or throws (a private window, blocked site data)
 * reads as 0 and writes nothing.
 */
export const NOLINK_TTL_MS = 15 * 60_000;

const keyFor = (sessionId: string) => `ef-join-nolink:${sessionId}`;

type Entry = { n: number; at: number };

function read(sessionId: string, now: number): Entry | null {
  try {
    const raw = window.localStorage.getItem(keyFor(sessionId));
    if (!raw) return null;
    const e = JSON.parse(raw) as Partial<Entry>;
    if (!Number.isInteger(e.n) || (e.n as number) < 0 || !Number.isFinite(e.at)) return null;
    // Older than the window: a different attempt, so it no longer counts.
    if (now - (e.at as number) > NOLINK_TTL_MS || (e.at as number) > now) return null;
    return e as Entry;
  } catch {
    return null;
  }
}

/** The nolinks counted so far (0 when none, stale, or storage is blocked). */
export function nolinkCount(sessionId: string, now = Date.now()): number {
  return read(sessionId, now)?.n ?? 0;
}

/** One more nolink. A stale or unreadable entry is overwritten from 1. */
export function recordNolink(sessionId: string, now = Date.now()): void {
  // Preview as user: an admin's device keeps nothing for the previewed person.
  if (isPreviewing()) return;
  try {
    const n = nolinkCount(sessionId, now) + 1;
    window.localStorage.setItem(keyFor(sessionId), JSON.stringify({ n, at: now }));
  } catch {
    // Storage refused: the count stays 0, as if never stored.
  }
}

/**
 * The call opened, or the session is over: start again. `before`: only an
 * entry recorded before that time (a press), so a nolink another tab records
 * after the press is kept.
 */
export function clearNolinks(sessionId: string, before?: number): void {
  try {
    if (before !== undefined) {
      const e = read(sessionId, Date.now());
      if (e && e.at >= before) return;
    }
    window.localStorage.removeItem(keyFor(sessionId));
  } catch {
    // Nothing stored, or storage refused: nothing to clear.
  }
}
