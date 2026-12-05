'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { Button } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Tag } from '@/components/atoms/Tag/Tag';
import type { ThankYouStatus, ThankYouVideo } from '@/lib/api/data/adminThankYou';
import {
  THANK_YOU_GIFT as G,
  THANK_YOU_STATUS,
  THANK_YOU_TABLE as T,
} from '@/lib/copy/adminThankYou';
import { cx } from '@/lib/utils/cx';
import { formatShortDate } from '@/lib/utils/format';
import { adminTable as t } from '../../_components/AdminTable';
import { RowCheck, SelectAllCheck } from '../../_components/RowChecks';
import styles from './VideoTable.module.css';

/** The status pill's colour (design `STAT`): blue to review, green, red, grey. */
const PILL: Record<ThankYouStatus, Parameters<typeof Tag>[0]['tone']> = {
  uploaded: 'progress',
  approved: 'success',
  rejected: 'danger',
  withdrawn: 'pending',
  invited: 'pending',
};

/**
 * Desktop columns (design `grid`): a checkbox track on the Waiting and
 * Approved tabs, and the last track widens to 150px where rows carry a
 * button ("Send reminder", "Give 3 credits").
 */
const COLUMNS = 'minmax(0,1.6fr) minmax(0,1fr) minmax(0,1.2fr) minmax(0,.8fr)';
const columns = (selectable: boolean, actionable: boolean) =>
  `${selectable ? 'var(--touch-target-min) ' : ''}${COLUMNS} ${actionable ? '150px' : '24px'}`;

/** A waiting invite opens nothing (design `waiting`); every other row opens the review. */
export const opensReview = (v: ThankYouVideo) => v.status !== 'invited';

export const nameOf = (s: string) => s || T.noName;

/** "0:48 · sent Dec 2"; while waiting, "Reminded Dec 1" or "No reminder sent" (design `info`). */
export function videoLine(v: ThankYouVideo, zone?: string): string {
  if (v.status === 'invited')
    return v.lastRemindedAt ? T.reminded(formatShortDate(v.lastRemindedAt, zone)) : T.notReminded;
  return T.video(v.length, formatShortDate(v.sentAt, zone));
}

type Props = {
  rows: ThankYouVideo[];
  zone?: string;
  /** The row whose review is open. */
  openId: string | null;
  onOpen: (v: ThankYouVideo) => void;
  /** Inside the card, under the rows (Show more). */
  footer?: ReactNode;
  /** The Waiting and Approved tabs: a checkbox per row and select all over the rows loaded. */
  select?: {
    /** Select all's name: "Select all mentees waiting". */
    allLabel: string;
    checked: readonly string[];
    onToggle: (id: string) => void;
    onToggleAll: () => void;
  };
  /** A waiting row's "Send reminder"; absent, waiting rows have no control. */
  onRemind?: (v: ThankYouVideo) => void;
  /** An approved row's "Give 3 credits". */
  onGive?: (v: ThankYouVideo) => void;
  /** Why a row's "Give 3 credits" is off (a deleted account, a gift being checked); null when on. */
  giveOff?: (v: ThankYouVideo) => string | null;
  /** The third column's header: "Last reminder" on the Waiting tab. */
  thirdColumn?: string;
};

/**
 * The videos table (Admin Thank-you videos.dc.html list), on the shared
 * admin table: Mentee with initials, Mentor, Video, Status. A row with a
 * video is opened by its name, a real button stretched over the row; a
 * waiting row opens nothing, and its one control is "Send reminder"; an
 * approved row's "Give 3 credits" sits above the stretched button. Phones
 * keep the name, "To {mentor} · {video}" and the button, with no checkboxes
 * (design `showCheck` is desktop only).
 */
export function VideoTable({
  rows,
  zone,
  openId,
  onOpen,
  footer,
  select,
  onRemind,
  onGive,
  giveOff,
  thirdColumn,
}: Props) {
  const C = T.columns;
  // A row's one button: a reminder while waiting, credits once approved.
  const actionOf = (v: ThankYouVideo) =>
    !opensReview(v) ? onRemind : v.status === 'approved' ? onGive : undefined;
  const actionable = rows.some((v) => !!actionOf(v));
  const picked = select ? rows.filter((r) => select.checked.includes(r.id)).length : 0;
  return (
    <div
      role="table"
      aria-label={T.label}
      className={cx(t.card, actionable && styles.actionable)}
      style={{ '--cols': columns(!!select, actionable) } as CSSProperties}
    >
      <div role="rowgroup">
        <div role="row" className={t.head}>
          {select && (
            <SelectAllCheck
              total={rows.length}
              picked={picked}
              label={select.allLabel}
              onToggle={select.onToggleAll}
            />
          )}
          <span role="columnheader">{C.mentee}</span>
          <span role="columnheader">{C.mentor}</span>
          <span role="columnheader">{thirdColumn ?? C.video}</span>
          <span role="columnheader">{C.status}</span>
          <span aria-hidden />
        </div>
      </div>
      <div role="rowgroup">
        {rows.map((v) => {
          const opens = opensReview(v);
          const mentee = nameOf(v.mentee);
          const mentor = nameOf(v.mentor);
          const line = videoLine(v, zone);
          const isChecked = !!select?.checked.includes(v.id);
          const act = actionOf(v);
          const off = (opens && giveOff?.(v)) || null;
          return (
            <div
              key={v.id}
              role="row"
              className={cx(
                t.row,
                !opens && t.static,
                isChecked && t.checked,
                v.id === openId && t.current,
              )}
            >
              {select && (
                <RowCheck
                  className={styles.check}
                  checked={isChecked}
                  label={T.select(mentee)}
                  onToggle={() => select.onToggle(v.id)}
                />
              )}
              <div role="cell" className={t.who}>
                <Avatar size="sm" initials={v.menteeInitials} tone="plain" alt="" />
                <div className={t.names}>
                  {opens ? (
                    <button
                      type="button"
                      className={t.opener}
                      aria-label={T.open(mentee, mentor)}
                      aria-haspopup="dialog"
                      onClick={() => onOpen(v)}
                    >
                      {mentee}
                    </button>
                  ) : (
                    <span className={t.name}>{mentee}</span>
                  )}
                  <span className={t.meta}>{T.narrow(mentor, line)}</span>
                </div>
              </div>
              <div role="cell" className={t.cell}>
                <span className={cx(t.text, t.plain)}>{mentor}</span>
              </div>
              <div role="cell" className={t.cell}>
                <span className={cx(t.text, t.pending)}>{line}</span>
              </div>
              <div role="cell" className={t.cell}>
                <Tag tone={PILL[v.status]} className={t.pill}>
                  {THANK_YOU_STATUS[v.status]}
                </Tag>
              </div>
              {act ? (
                <span role="cell" className={styles.end}>
                  <Button
                    variant="secondary-outlined"
                    size="small"
                    aria-label={opens ? G.giveName(mentee) : T.remindName(mentee)}
                    aria-haspopup="dialog"
                    unavailable={!!off}
                    title={off ?? undefined}
                    onClick={() => act(v)}
                  >
                    {opens ? G.give : T.remind}
                  </Button>
                </span>
              ) : (
                <span aria-hidden className={cx(t.chevron, styles.chevron)}>
                  {opens && <Icon name="chevron_right" size={20} />}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {footer && <div className={t.foot}>{footer}</div>}
    </div>
  );
}
