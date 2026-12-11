import { SEEN_KEY } from './whatsNew';

/**
 * What's new page (/help/whats-new): which updates are "New for you", and the
 * seen key that remembers a visit. Seen lives on the account (`/me.seen_items`,
 * the same list the What's new tours use, ADR 0014), so a visit on a phone
 * clears the dot on the laptop too. One key per visit that found something
 * newer: `help-updates:<unix seconds of the newest update>`. The latest one is
 * the last visit's mark; older keys are never read again.
 */

export const UPDATES_SEEN_PREFIX = 'help-updates:';

/** Never visited: updates this recent are new to them; older ones aren't news any more. */
export const FIRST_VISIT_DAYS = 30;
const DAY_MS = 86_400_000;

/** What the rules need from an update: when it shipped (ISO), if known. */
type Dated = { date: string | null };

/** To the whole second, as the key keeps it, so a marked update never reads as newer than its mark. */
const timeOf = (iso: string | null): number | null => {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : Math.floor(t / 1000) * 1000;
};

/** The newest update's time this account has marked seen (ms), or null if none. */
export function lastSeenAt(seenItems: readonly string[] | undefined): number | null {
  let last: number | null = null;
  for (const key of seenItems ?? []) {
    if (!key.startsWith(UPDATES_SEEN_PREFIX)) continue;
    const rest = key.slice(UPDATES_SEEN_PREFIX.length);
    if (!/^\d{1,12}$/.test(rest)) continue;
    const ms = Number(rest) * 1000;
    if (last === null || ms > last) last = ms;
  }
  return last;
}

/**
 * New for you: shipped after the last visit's mark; with no visit yet, shipped
 * in the last FIRST_VISIT_DAYS. An update with no date, or dated after now (a
 * skewed clock, a draft), is never new: it can't be placed against a visit.
 */
export function isNewForYou(update: Dated, lastSeen: number | null, now: number): boolean {
  const t = timeOf(update.date);
  if (t === null || t > now) return false;
  if (lastSeen === null) return t > now - FIRST_VISIT_DAYS * DAY_MS;
  return t > lastSeen;
}

/** How many of these are new for this account (the Help menu's dot is "any"). */
export function newForYouCount(
  updates: readonly Dated[],
  seenItems: readonly string[] | undefined,
  now: number,
): number {
  const last = lastSeenAt(seenItems);
  return updates.filter((u) => isNewForYou(u, last, now)).length;
}

/**
 * The key that marks these updates seen, or null when there is nothing newer
 * than the account's mark (so a visit with nothing new writes nothing).
 */
export function seenKeyFor(
  updates: readonly Dated[],
  seenItems: readonly string[] | undefined,
  now: number,
): string | null {
  // Never a future date: a mark past now would hide everything shipped before it.
  let newest: number | null = null;
  for (const u of updates) {
    const t = timeOf(u.date);
    if (t !== null && t <= now && (newest === null || t > newest)) newest = t;
  }
  if (newest === null) return null;
  const seconds = newest / 1000;
  const last = lastSeenAt(seenItems);
  if (last !== null && newest <= last) return null;
  const key = `${UPDATES_SEEN_PREFIX}${seconds}`;
  return SEEN_KEY.test(key) ? key : null;
}
