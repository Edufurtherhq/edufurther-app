import type { Ref } from 'react';
import Link from 'next/link';
import { Button, ButtonAnchor } from '@/components/atoms/Button/Button';
import {
  followLabel,
  followLinkProps,
  type FollowLink,
} from '@/components/atoms/ExternalLink/ExternalLink';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import { SupportLine } from '@/components/molecules/SupportLine/SupportLine';
import { CALL_COPY, TROUBLE_COPY } from '@/lib/copy/session';
import { providerJoin } from '@/lib/utils/sessionPhase';
import { meetHint } from '../../_components/lobbyModel';
import type { CallMessageView } from './callModel';
import styles from './CallScreen.module.css';

type Props = {
  view: CallMessageView;
  onRetry: () => void;
  /** Move to Google Meet (`/meet`) and, once moved, Join on Google Meet (`/enter`). */
  meet?: { move: FollowLink; join: FollowLink };
};

/**
 * Our message over the call area (Session Join.dc.html `showCallMsg`): a
 * spinner or the icon disc, the title and the line under it. A failure is an
 * alert; starting and permission are said by the page's LiveRegion.
 * `inlineActions`: its buttons inside it (desktop); phones put them under the
 * call. `headingRef`: where focus goes after Try again or Rejoin.
 */
export function CallMessage({
  view,
  onRetry,
  meet,
  inlineActions,
  headingRef,
}: Props & { inlineActions: boolean; headingRef?: Ref<HTMLHeadingElement> }) {
  return (
    <div className={styles.message} role={view.role}>
      {view.spinner && <Spinner size={40} />}
      {view.icon && (
        <span className={styles.messageIcon} aria-hidden>
          <Icon name={view.icon} size={32} />
        </span>
      )}
      <div className={styles.messageText}>
        <h2 ref={headingRef} tabIndex={-1} className={styles.messageTitle}>
          {view.title}
        </h2>
        {view.body && <span className={styles.messageBody}>{view.body}</span>}
      </div>
      {inlineActions && <CallMessageActions view={view} onRetry={onRetry} meet={meet} />}
    </div>
  );
}

/** Try again, the way back to the session, or the way to Google Meet. */
export function CallMessageActions({ view, onRetry, meet }: Props) {
  const offer = meet ? view.offer : undefined;
  if (!view.retry && !view.back && !offer) return null;
  const T = TROUBLE_COPY;
  const way = meet && (offer === 'joinMeet' ? meet.join : meet.move);
  const main =
    offer === 'move' ? T.move : offer === 'joinMeet' ? providerJoin('google_meet').join : null;
  const hint = way && meetHint(!!way.sameWindow);
  return (
    <div className={styles.messageActions}>
      {view.retry && (
        <Button size="large" onClick={onRetry}>
          {CALL_COPY.tryAgain}
        </Button>
      )}
      {/* Plain links, not next/link: each route records an arrival (ADR 0009). */}
      {way && main && (
        <>
          <ButtonAnchor size="large" {...followLinkProps(way, main)}>
            {followLabel(way, main)}
          </ButtonAnchor>
          <SupportLine variant="stacked" tone="dark" caption={hint ?? undefined} />
        </>
      )}
      {way && offer === 'moveLink' && (
        <SupportLine
          variant="stacked"
          tone="dark"
          follow={way}
          linkLabel={followLabel(way, T.move)}
          caption={hint ?? undefined}
        />
      )}
      {view.back && (
        <Link href={view.back.href} prefetch={false} className={styles.messageLink}>
          {view.back.label}
        </Link>
      )}
    </div>
  );
}
