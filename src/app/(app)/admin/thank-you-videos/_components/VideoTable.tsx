'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Tag } from '@/components/atoms/Tag/Tag';
import type { ThankYouStatus, ThankYouVideo } from '@/lib/api/data/adminThankYou';
import { THANK_YOU_STATUS, THANK_YOU_TABLE as T } from '@/lib/copy/adminThankYou';
import { cx } from '@/lib/utils/cx';
import { formatShortDate } from '@/lib/utils/format';
import { adminTable as t } from '../../_components/AdminTable';
import styles from './VideoTable.module.css';

/** The status pill's colour (design `STAT`): blue to review, green, red, grey. */
const PILL: Record<ThankYouStatus, Parameters<typeof Tag>[0]['tone']> = {
  uploaded: 'progress',
  approved: 'success',
  rejected: 'danger',
  withdrawn: 'pending',
  invited: 'pending',
};

/** Desktop columns (design `grid`). PR 4's reminders widen the last track and add a checkbox column. */
const COLUMNS = 'minmax(0,1.6fr) minmax(0,1fr) minmax(0,1.2fr) minmax(0,.8fr) 24px';

/** A waiting invite opens nothing (design `waiting`); every other row opens the review. */
export const opensReview = (v: ThankYouVideo) => v.status !== 'invited';

export const nameOf = (s: string) => s || T.noName;

/** "0:48 · sent Dec 2", or "No video yet" while waiting. */
export function videoLine(v: ThankYouVideo, zone?: string): string {
  if (v.status === 'invited') return T.noVideo;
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
};

/**
 * The videos table (Admin Thank-you videos.dc.html list), on the shared
 * admin table: Mentee with initials, Mentor, Video, Status. A row with a
 * video is opened by its name, a real button stretched over the row; a
 * waiting row has no control and opens nothing. Phones keep the name and
 * "To {mentor} · {video}".
 */
export function VideoTable({ rows, zone, openId, onOpen, footer }: Props) {
  const C = T.columns;
  return (
    <div
      role="table"
      aria-label={T.label}
      className={t.card}
      style={{ '--cols': COLUMNS } as CSSProperties}
    >
      <div role="rowgroup">
        <div role="row" className={t.head}>
          <span role="columnheader">{C.mentee}</span>
          <span role="columnheader">{C.mentor}</span>
          <span role="columnheader">{C.video}</span>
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
          return (
            <div
              key={v.id}
              role="row"
              className={cx(t.row, !opens && t.static, v.id === openId && t.current)}
            >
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
              {/* PR 4 (reminders) puts a waiting row's "Send reminder" here. */}
              <span aria-hidden className={cx(t.chevron, styles.chevron)}>
                {opens && <Icon name="chevron_right" size={20} />}
              </span>
            </div>
          );
        })}
      </div>
      {footer && <div className={t.foot}>{footer}</div>}
    </div>
  );
}
