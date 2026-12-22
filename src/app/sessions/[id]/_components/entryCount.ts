import { isPreviewing } from '@/lib/api/data/previewStore';

/**
 * How many times something went wrong getting into one session's call, on this
 * device, by kind. The one counter for the join page:
 *
 * - `nolink`: `/enter` came back with "no way in" (`?enter=nolink`). Each
 *   lands in a new tab (Join opens one), so a count kept in page state never
 *   reaches 2.
 * - `trouble`: Try again pressed while the call wasn't opening for this
 *   person (`entry_trouble`, decision 392). Two, still with the trouble, and
 *   the page offers Google Meet first.
 *
 * localStorage, not sessionStorage: a `noopener` tab doesn't inherit
 * sessionStorage. A count and a time only, no personal data, keyed by kind and
 * the session's opaque id; gone after ENTRY_COUNT_TTL_MS or when cleared (the
 * session ends, or the trouble clears). Storage that is missing or throws (a
 * private window, blocked site data) reads as 0 and writes nothing.
 */
export const ENTRY_COUNT_TTL_MS = 15 * 60_000;

export type EntryCountKind = 'nolink' | 'trouble';
const KINDS: readonly EntryCountKind[] = ['nolink', 'trouble'];

const keyFor = (kind: EntryCountKind, sessionId: string) => `ef-join-${kind}:${sessionId}`;

type Entry = { n: number; at: number };

function read(kind: EntryCountKind, sessionId: string, now: number): Entry | null {
  try {
    const key = keyFor(kind, sessionId);
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const e = JSON.parse(raw) as Partial<Entry>;
    const valid = Number.isInteger(e.n) && (e.n as number) >= 0 && Number.isFinite(e.at);
    // Older than the window: a different attempt, so it no longer counts.
    if (valid && now - (e.at as number) <= ENTRY_COUNT_TTL_MS && (e.at as number) <= now) {
      return e as Entry;
    }
    // Stale or unreadable: gone, so the device keeps nothing that no longer counts.
    window.localStorage.removeItem(key);
    return null;
  } catch {
    return null;
  }
}

/** The count so far (0 when none, stale, or storage is blocked). */
export function entryCount(kind: EntryCountKind, sessionId: string, now = Date.now()): number {
  return read(kind, sessionId, now)?.n ?? 0;
}

/** One more. A stale or unreadable entry is overwritten from 1. */
export function recordEntry(kind: EntryCountKind, sessionId: string, now = Date.now()): void {
  // Preview as user: an admin's device keeps nothing for the previewed person.
  if (isPreviewing()) return;
  try {
    const n = entryCount(kind, sessionId, now) + 1;
    window.localStorage.setItem(keyFor(kind, sessionId), JSON.stringify({ n, at: now }));
  } catch {
    // Storage refused: the count stays 0, as if never stored.
  }
}

/**
 * Nothing left to count: the session is over (every kind), or the trouble has
 * cleared (`trouble`). Otherwise a count only expires with
 * ENTRY_COUNT_TTL_MS. A nolink is never cleared on a press that seemed to
 * work: it keeps its new tab on our page, so the tab that pressed sees no return.
 */
export function clearEntries(sessionId: string, kind?: EntryCountKind): void {
  for (const k of kind ? [kind] : KINDS) {
    try {
      window.localStorage.removeItem(keyFor(k, sessionId));
    } catch {
      // Nothing stored, or storage refused: nothing to clear.
    }
  }
}
