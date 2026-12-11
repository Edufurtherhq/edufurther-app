'use client';

import { useEffect, useState } from 'react';
import { isNewForYou, lastSeenAt, newForYouCount, seenKeyFor } from '@/lib/utils/updatesSeen';
import type { HelpRole, WhatsNew } from '@/types/help';
import { useWhatsNew } from './help';
import { useMarkSeen, useSeenHere } from './seenItems';
import { useViewer } from './viewer';

/**
 * What's new and the account's seen list together: which updates are new for
 * this person, and the Help menu's dot. The rules are in lib/utils/updatesSeen.
 */

const EMPTY: ReadonlySet<string> = new Set();

/** The account's seen keys: /me's, plus this tab's own (a write still on its way). */
function useSeenKeys(): { viewerId: string | null; seen: readonly string[] | undefined } {
  const viewer = useViewer();
  const member = viewer.kind === 'member' ? viewer : null;
  const viewerId = member?.id ?? null;
  const here = useSeenHere(viewerId);
  const fromMe = member?.seenItems;
  const seen = here.size === 0 ? fromMe : [...(fromMe ?? []), ...here];
  return { viewerId, seen };
}

/**
 * On the What's new page: the keys of the updates that are new for this
 * person, decided once from the seen list as it was when the page opened (so
 * the tint stays while they read), and the visit marked seen on the account.
 * Nothing is marked before both the updates and the viewer are known; nothing
 * is written in Preview as user (markSeen).
 */
export function useNewForYou(data: WhatsNew | null): ReadonlySet<string> {
  const { viewerId, seen } = useSeenKeys();
  const markSeen = useMarkSeen(viewerId);
  const [now] = useState(() => Date.now());
  const [opened, setOpened] = useState<{ keys: ReadonlySet<string>; mark: string | null } | null>(
    null,
  );

  if (opened === null && data && viewerId) {
    const last = lastSeenAt(seen);
    setOpened({
      keys: new Set(data.updates.filter((u) => isNewForYou(u, last, now)).map((u) => u.key)),
      mark: seenKeyFor(data.updates, seen, now),
    });
  }

  const mark = opened?.mark ?? null;
  useEffect(() => {
    if (mark) markSeen(mark);
  }, [mark, markSeen]);

  return opened?.keys ?? EMPTY;
}

/**
 * The Help menu's dot (AppShell `helpNew`): true when What's new has an update
 * this person hasn't seen. False while anything is unknown, so the dot never
 * flashes on. For the shell's Help item (PR 5); reads the same cached query
 * the page does.
 */
export function useHasUnseenUpdates(role: HelpRole | null, enabled = true): boolean {
  const { viewerId, seen } = useSeenKeys();
  const { data } = useWhatsNew(enabled && viewerId ? role : null);
  const [now] = useState(() => Date.now());
  if (!data || !viewerId) return false;
  return newForYouCount(data.updates, seen, now) > 0;
}
