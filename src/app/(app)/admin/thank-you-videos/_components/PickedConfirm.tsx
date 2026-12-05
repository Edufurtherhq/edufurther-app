'use client';

import type { ReactNode } from 'react';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import { Notice } from '@/components/molecules/Notice/Notice';
import { ConfirmDialog } from '@/components/templates/ConfirmDialog/ConfirmDialog';
import type { ThankYouVideo } from '@/lib/api/data/adminThankYou';

/** The words a picked-rows confirm needs (THANK_YOU_REMIND, THANK_YOU_GIFT). */
export type PickedCopy = {
  /** Named by who it is for; with nobody left, it says so. */
  title: (count: number, first: string) => string;
  /** The rows left out, by name. */
  skipping: (names: string[]) => string;
  cancel: string;
  confirm: (count: number) => string;
  nobody: string;
  pending: string;
};

type Props = {
  /** The rows picked: one row's button, or the bulk bar's checks. */
  rows: ThankYouVideo[];
  /** Left out of the action; the confirm says so above its buttons. */
  skip: (v: ThankYouVideo) => boolean;
  copy: PickedCopy;
  body: string;
  icon: IconName;
  pending: boolean;
  error: string | null;
  /** The outcome is unknown: the action stays off, only Cancel and close are left. */
  locked?: boolean;
  /** The rows to act on: those not skipped. */
  onConfirm: (to: ThankYouVideo[]) => void;
  onCancel: () => void;
  /** More of the body, under the skipped notice (the reminder's email preview). */
  children?: (to: ThankYouVideo[]) => ReactNode;
};

/**
 * The Thank-you videos' "do this to the rows picked?" (the shared confirm,
 * Admin Thank-you videos.dc.html `remindOpen`): who it is for, who is skipped
 * and why. Send a reminder and Give credits both open it.
 */
export function PickedConfirm({
  rows,
  skip,
  copy,
  body,
  icon,
  pending,
  error,
  locked = false,
  onConfirm,
  onCancel,
  children,
}: Props) {
  const skipped = rows.filter(skip);
  const to = rows.filter((v) => !skip(v));
  return (
    <ConfirmDialog
      title={copy.title(to.length, to[0]?.menteeFirst ?? '')}
      body={body}
      icon={icon}
      tone="default"
      layout="end"
      keepLabel={copy.cancel}
      confirmLabel={to.length === 0 ? copy.nobody : copy.confirm(to.length)}
      pendingLabel={copy.pending}
      confirmDisabled={to.length === 0 || locked}
      onKeep={onCancel}
      onConfirm={() => onConfirm(to)}
      pending={pending}
      error={error}
      noReplay
    >
      {skipped.length > 0 && (
        <Notice tone="brand">{copy.skipping(skipped.map((v) => v.menteeFirst || v.mentee))}</Notice>
      )}
      {children?.(to)}
    </ConfirmDialog>
  );
}
