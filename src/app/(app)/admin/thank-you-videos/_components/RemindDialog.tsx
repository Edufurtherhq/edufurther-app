'use client';

import { useState } from 'react';
import { Notice } from '@/components/molecules/Notice/Notice';
import { ConfirmDialog } from '@/components/templates/ConfirmDialog/ConfirmDialog';
import type { ThankYouVideo } from '@/lib/api/data/adminThankYou';
import { THANK_YOU_REMIND as R } from '@/lib/copy/adminThankYou';
import styles from './RemindDialog.module.css';

const DAY_MS = 24 * 60 * 60_000;

/**
 * Reminded in the last day: the server skips them (`reminded_recently`), so the
 * confirm does too. A stamp ahead of our clock counts as recent: the safe side.
 */
export const remindedRecently = (v: ThankYouVideo, now = Date.now()) =>
  !!v.lastRemindedAt && now - Date.parse(v.lastRemindedAt) < DAY_MS;

type Props = {
  /** The waiting invites picked: one row's button, or the bulk bar's checks. */
  rows: ThankYouVideo[];
  pending: boolean;
  error: string | null;
  /** The outcome is unknown: Send stays off, only Cancel and close are left. */
  locked: boolean;
  /** "Sending… 25 of 60 done." on a list long enough for batches; null otherwise. */
  progress: string | null;
  /** The invites to send to: those not reminded in the last day. */
  onSend: (ids: string[]) => void;
  onCancel: () => void;
};

/**
 * "Send a reminder to Zainab?" (Admin Thank-you videos.dc.html `remindOpen`,
 * the shared confirm): who gets it, who is skipped for a recent reminder, and
 * the email's words. While it sends (up to about a minute) it can't be closed
 * and says to keep the page open. Once the outcome is unknown it stays open
 * with Send off, so nobody sends twice before the list catches up.
 */
export function RemindDialog({ rows, pending, error, locked, progress, onSend, onCancel }: Props) {
  // The clock when it opened: the split doesn't move while it is open.
  const [now] = useState(() => Date.now());
  const skipped = rows.filter((v) => remindedRecently(v, now));
  const to = rows.filter((v) => !remindedRecently(v, now));
  // The preview is addressed to the first person it goes to (design `ex`).
  const ex = to[0] ?? rows[0];
  const mentee = ex?.menteeFirst || R.someone;
  const mentor = ex?.mentor || R.yourMentor;
  return (
    <ConfirmDialog
      title={R.title(to.length, to[0]?.menteeFirst ?? '')}
      body={R.body}
      icon="send"
      tone="default"
      layout="end"
      keepLabel={R.cancel}
      confirmLabel={to.length === 0 ? R.nobody : R.send(to.length)}
      pendingLabel={R.sending}
      confirmDisabled={to.length === 0 || locked}
      onKeep={onCancel}
      onConfirm={() => onSend(to.map((v) => v.id))}
      pending={pending}
      error={error}
      noReplay
    >
      {skipped.length > 0 && (
        <Notice tone="brand">{R.skipping(skipped.map((v) => v.menteeFirst || v.mentee))}</Notice>
      )}
      <div className={styles.preview}>
        <span className={styles.label}>{R.preview}</span>
        <span className={styles.subject}>{R.subject(mentor)}</span>
        <span className={styles.text}>
          {R.greeting(mentee)}
          {'\n'}
          {R.line(mentor)}
        </span>
        {/* The design's "Edit this email" link is left out: the reminder's
            words live in Emailit, and where it should point is the owner's call. */}
      </div>
      <p role="status" className={styles.busy}>
        {pending ? (progress ?? R.busy) : ''}
      </p>
    </ConfirmDialog>
  );
}
