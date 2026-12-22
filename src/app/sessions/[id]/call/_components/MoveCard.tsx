import { ButtonAnchor } from '@/components/atoms/Button/Button';
import {
  followLabel,
  followLinkProps,
  type FollowLink,
} from '@/components/atoms/ExternalLink/ExternalLink';
import { Icon } from '@/components/atoms/Icon/Icon';
import { IconButton } from '@/components/atoms/IconButton/IconButton';
import { SupportLine } from '@/components/molecules/SupportLine/SupportLine';
import { TROUBLE_COPY } from '@/lib/copy/session';
import { meetHint } from '../../_components/lobbyModel';
import styles from './CallScreen.module.css';

/**
 * The card over the call while the other person can't get in (decision 392,
 * Session Join.dc.html `tile.hasMove`): bottom centre of the call area, just
 * above Daily's own control bar (owner, 22 Dec, canvas joinfix3 B); full width
 * on phones. Said once by the page's LiveRegion, so
 * no live role of its own (it would be heard twice), and it never takes focus.
 *
 * Not a Notice: Notice is the legacy ringed notice the owner is removing from
 * the design system (22 Dec), so new UI doesn't extend it.
 */
export function MoveCard({
  otherFirst,
  move,
  onClose,
}: {
  otherFirst: string;
  move: FollowLink;
  onClose: () => void;
}) {
  const C = TROUBLE_COPY.card;
  return (
    <div className={styles.moveCard}>
      <Icon name="info" size={22} className={styles.moveCardIcon} />
      <div className={styles.moveCardText}>
        <span className={styles.moveCardTitle}>{C.title(otherFirst)}</span>
        <span className={styles.moveCardBody}>{C.body(otherFirst)}</span>
        <ButtonAnchor
          {...followLinkProps(move, TROUBLE_COPY.move)}
          size="large"
          className={styles.moveCardButton}
        >
          {followLabel(move, TROUBLE_COPY.move)}
        </ButtonAnchor>
        <SupportLine variant="stacked" align="start" caption={meetHint(!!move.sameWindow)} />
      </div>
      <IconButton
        icon="close"
        size="sm"
        aria-label={C.dismiss}
        onClick={onClose}
        className={styles.moveCardClose}
      />
    </div>
  );
}
