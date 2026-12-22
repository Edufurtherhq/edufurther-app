'use client';

import type { FollowLink } from '@/components/atoms/ExternalLink/ExternalLink';
import { ConfirmDialog } from '@/components/templates/ConfirmDialog/ConfirmDialog';
import { TROUBLE_COPY } from '@/lib/copy/session';

type MoveToMeetConfirmProps = {
  /** The other person, who is in the EduFurther call now. */
  otherFirst: string;
  /** In the EduFurther call now: the safe choice is "Stay in the call", else "Not now". */
  joined: boolean;
  /** Our move route (`meetPath`): the confirm is that link. `onFollow`: told it was followed. */
  move: FollowLink;
  onClose: () => void;
};

/**
 * "Move to Google Meet in a new tab?" (Session Join.dc.html `moveOpen`;
 * without "in a new tab" where it opens in this window,
 * decision 392): asked only when the other person is in the EduFurther call,
 * since moving takes the session away from them. One dialog for the session
 * page and the call page, on ConfirmDialog as VideoSwitchConfirm is.
 *
 * Not a danger confirm: nothing is lost, and the other person is told where
 * to join. So `swap_horiz` in blue, and the move is the primary. It is a
 * link, so the browser opens the tab itself and no popup is blocked.
 */
export function MoveToMeetConfirm({ otherFirst, joined, move, onClose }: MoveToMeetConfirmProps) {
  const C = TROUBLE_COPY.confirm;
  return (
    <ConfirmDialog
      title={C.title(!!move.sameWindow)}
      subtitle={C.body(otherFirst)}
      icon="swap_horiz"
      tone="default"
      keepLabel={joined ? C.stay : C.notNow}
      confirmLabel={TROUBLE_COPY.move}
      confirmLink={move}
      onKeep={onClose}
      onConfirm={onClose}
    />
  );
}
