'use client';

import { useState } from 'react';
import { Button, type ButtonVariant } from '@/components/atoms/Button/Button';
import { Textarea } from '@/components/atoms/Input/Input';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import { confirmClose } from '@/components/molecules/ConfirmActions/ConfirmActions';
import { FormField } from '@/components/molecules/FormField/FormField';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import { ModalShell } from '@/components/templates/ModalShell/ModalShell';
import {
  REVIEW_REASON_MAX,
  type ThankYouPlayback,
  type ThankYouVideo,
} from '@/lib/api/data/adminThankYou';
import { THANK_YOU_REVIEW as C } from '@/lib/copy/adminThankYou';
import styles from './ReviewDialog.module.css';
import { FieldError } from '@/components/molecules/FieldError/FieldError';

/** The clip on its way (its token, then the player's code), named for a screen reader. */
function ClipLoading() {
  return (
    <span role="status" className={styles.loading}>
      <Spinner size={32} />
      <span className="sr-only">{C.player.loading}</span>
    </span>
  );
}

/** Mux's player is a few hundred kB: loaded when a dialog first shows a clip, never with the list. */
const VideoPlayer = lazyPart(
  () => import('@/lib/vendor/mux/VideoPlayer').then((m) => m.VideoPlayer),
  { onDemand: true, loading: () => <ClipLoading /> },
);

export type ReviewAction = 'approve' | 'reject' | 'withdraw';

type Props = {
  video: ThankYouVideo;
  title: string;
  subtitle: string;
  /** The clip's signed playback: the newest the page has, refetched before it expires. */
  playback: { data: ThankYouPlayback | undefined; failed: boolean; onRetry: () => void };
  /** The action on its way, if any. */
  pending: ReviewAction | null;
  /** Why the last action failed (our copy), shown above the buttons. */
  error: string | null;
  /** Someone else reviewed it meanwhile: nothing is left to decide here. */
  settled: boolean;
  onApprove: () => void;
  onReject: (reason: string) => void;
  onDelete: () => void;
  onClose: () => void;
};

/**
 * The review (Admin Thank-you videos.dc.html `detailOn`, the shared Modal,
 * kind form): the clip, then the decision. A video to review offers Delete,
 * Reject and Approve; Reject asks for an optional reason in place; a decided
 * one shows its reason and only Delete; a deleted one, nothing.
 */
export function ReviewDialog({
  video,
  title,
  subtitle,
  playback,
  pending,
  error,
  settled,
  onApprove,
  onReject,
  onDelete,
  onClose,
}: Props) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  // The token the player was given stays until it fails or is reloaded: a
  // fresh one mid-clip would restart it. A reload takes the newest.
  const [pinned, setPinned] = useState<ThankYouPlayback | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [playerFailed, setPlayerFailed] = useState(false);
  if (!pinned && playback.data) setPinned(playback.data);

  const reload = () => {
    setPlayerFailed(false);
    setAttempt((a) => a + 1);
    setPinned(playback.data ?? null);
    if (playback.failed || !playback.data) playback.onRetry();
  };

  const busy = pending !== null;
  const action = (
    key: string,
    label: string,
    variant: ButtonVariant,
    onClick: () => void,
    mine?: ReviewAction,
  ) => (
    <Button
      key={key}
      size="large"
      variant={variant}
      onClick={onClick}
      busy={!!mine && pending === mine}
      disabled={busy && pending !== mine}
    >
      {label}
    </Button>
  );
  const remove = action('delete', C.remove, 'text-destructive', onDelete, 'withdraw');
  const actions = settled
    ? []
    : rejecting
      ? [
          action('back', C.back, 'text', () => {
            setRejecting(false);
            setReason('');
          }),
          action('reject', C.rejectVideo, 'primary', () => onReject(reason), 'reject'),
        ]
      : video.status === 'uploaded'
        ? [
            remove,
            action('reject', C.reject, 'secondary-outlined', () => setRejecting(true)),
            action('approve', C.approve, 'primary', onApprove, 'approve'),
          ]
        : video.status === 'withdrawn'
          ? []
          : [remove];

  // ×, Escape: nothing while a decision is on its way, so its answer is seen here.
  const closing = confirmClose(busy, onClose);
  const failed = playerFailed || playback.failed;
  const clip = pinned;
  return (
    <ModalShell
      title={title}
      subtitle={subtitle}
      size="md"
      onClose={closing.onClose}
      closeDisabled={closing.closeDisabled}
      // Someone's video and its signed link: never in a session replay.
      noReplay
    >
      <div className={styles.body}>
        {/* A deleted video has no clip left to show (the design draws the frame for every row). */}
        {video.hasClip && (
          <div role="group" aria-label={C.player.label(video.mentee)} className={styles.frame}>
            {failed ? (
              <span className={styles.failed}>
                {C.player.failed}
                <Button
                  variant="secondary-outlined"
                  size="small"
                  onClick={reload}
                  className={styles.reload}
                >
                  {C.player.reload}
                </Button>
              </span>
            ) : clip ? (
              <VideoPlayer
                key={attempt}
                playbackId={clip.playbackId}
                token={clip.token}
                onError={() => setPlayerFailed(true)}
                className={styles.player}
              />
            ) : (
              <ClipLoading />
            )}
          </div>
        )}
        {video.reason && (
          <p className={styles.reason}>
            <span className={styles.reasonLabel}>{C.reason}</span>
            {video.reason}
          </p>
        )}
        {rejecting && !settled && (
          <FormField label={C.reasonField}>
            {(control) => (
              <Textarea
                {...control}
                // Opened by Reject: the reason is where the person goes next.
                autoFocus
                rows={2}
                maxLength={REVIEW_REASON_MAX}
                placeholder={C.reasonPlaceholder}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={busy}
              />
            )}
          </FormField>
        )}
        {/* Always in the page, filled on failure, so it is read out. */}
        <div role="alert" className={styles.alert}>
          {error && <FieldError live={false}>{error}</FieldError>}
        </div>
        {actions.length > 0 && <div className={styles.actions}>{actions}</div>}
      </div>
    </ModalShell>
  );
}
