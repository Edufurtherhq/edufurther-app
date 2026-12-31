'use client';

import { useEffect, useState } from 'react';
import type { FollowLink } from '@/components/atoms/ExternalLink/ExternalLink';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import { track } from '@/lib/analytics/track';
import { enterPath, meetPath } from '@/lib/utils/sessionEnter';
import { canHandOffToSafari } from '@/lib/utils/standalone';
import type { SessionRoom } from '@/types/booking';
import { clearEntries, entryCount, recordEntry } from './entryCount';
import { isMine, standingOf, troubleOf, type DrawnPhase, type Trouble } from './lobbyModel';

// Asked only while the other person is in the call: never part of the first load.
const MoveToMeetConfirm = lazyPart(
  () =>
    import('@/components/templates/MoveToMeetConfirm/MoveToMeetConfirm').then(
      (m) => m.MoveToMeetConfirm,
    ),
  { close: (p) => p.onClose() },
);

/**
 * Getting in when the EduFurther video call won't open (decision 392), for the
 * session page and the call page: which state the session is in, the tries
 * counted on this device, the move link, and its confirm (only while the other
 * person is in the EduFurther call, since moving takes the session from them).
 */
export function useEntryTrouble({
  id,
  room,
  phase,
  joined = false,
}: {
  id: string;
  room: SessionRoom | null | undefined;
  /** The page's phase; null while loading. */
  phase: DrawnPhase | null;
  /** The viewer is in the EduFurther call (the call page, joined): the confirm offers to stay. */
  joined?: boolean;
}) {
  // Read on the first client render: the page draws no session on the server
  // (its read runs in the browser), so nothing here can differ at hydration.
  const [tries, setTries] = useState(() =>
    typeof window === 'undefined' ? 0 : entryCount('trouble', id),
  );
  const trouble: Trouble = room && phase ? troubleOf(room, phase, tries) : 'none';

  // The call opened (or the session moved): earlier tries no longer count.
  const cleared = !!room && room.me.entryTrouble !== true;
  if (cleared && tries) setTries(0);
  useEffect(() => {
    if (cleared) clearEntries(id, 'trouble');
  }, [cleared, id]);

  // Whose call didn't open, as last seen here, so "moved" can say it truthfully.
  const [who, setWho] = useState<'mine' | 'other' | null>(null);
  const seenWho = isMine(trouble) ? 'mine' : trouble === 'other' ? 'other' : null;
  if (seenWho && seenWho !== who) setWho(seenWho);

  const [asking, setAsking] = useState(false);
  // The installed iPhone app opens Google Meet in Safari (ADR 0013), in this window.
  const inSafari = canHandOffToSafari();
  const same = inSafari ? { sameWindow: true } : {};
  const link = { href: meetPath(id, { inSafari }), ...same };
  const otherHere = !!room && standingOf(room.booking.other, room) === 'here';
  const moved = () => track('session_move_to_meet', { session_id: id });
  const onFollow: FollowLink['onFollow'] = (e) => {
    // A click asks first; a middle-click opens the tab it was asked to.
    if (otherHere && e && e.type === 'click') {
      e.preventDefault();
      setAsking(true);
      return;
    }
    moved();
  };

  return {
    trouble,
    movedWho: who,
    move: { ...link, onFollow } satisfies FollowLink,
    /** Join on Google Meet once moved: Join's own route, which hands over the Meet. */
    enter: { href: enterPath(id, { inSafari }), ...same } satisfies FollowLink,
    /** Try again pressed while the call wasn't opening: one more try. */
    onTry: () => {
      recordEntry('trouble', id);
      setTries(entryCount('trouble', id));
    },
    dialog:
      asking && room ? (
        <MoveToMeetConfirm
          otherFirst={room.booking.other.firstName}
          joined={joined}
          move={{ ...link, onFollow: moved }}
          onClose={() => setAsking(false)}
        />
      ) : null,
  };
}
