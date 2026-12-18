'use client';

import type { CSSProperties, Ref } from 'react';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Tag } from '@/components/atoms/Tag/Tag';
import type {
  AdminSessionPerson,
  AdminSessionRow,
  SessionStatus,
} from '@/lib/api/data/adminSessions';
import { SESSION_TABLE as T } from '@/lib/copy/adminSessions';
import { cx } from '@/lib/utils/cx';
import { adminTable as t } from '../../_components/AdminTable';
import { lastCell, lastHead, sessionTitle, shortId, statusTag, whenText } from './sessionLines';
import styles from './SessionTable.module.css';

const COLUMNS =
  'minmax(0,1.6fr) minmax(0,1.3fr) minmax(0,1.3fr) minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.1fr) 24px';

type Props = {
  rows: AdminSessionRow[];
  /** The status the tiles filter by; it names the last column. Null: all. */
  statusFilter: SessionStatus | null;
  /** The admin's zone: every time on the row reads in it. */
  zone: string;
  /** The clock the waits and countdowns are read against. */
  now: Date;
  openId: string | null;
  onOpen: (id: string) => void;
  /** Each row's open button, so focus can come back to it when the drawer closes. */
  rowRef: (id: string) => Ref<HTMLButtonElement>;
};

function Person({ p }: { p: AdminSessionPerson }) {
  return (
    <div role="cell" className={cx(t.cell, styles.person)}>
      <Avatar
        size="sm"
        initials={p.initials}
        tone={p.cover}
        src={p.avatarUrl}
        focus={p.avatarFocus}
        alt=""
      />
      <span className={t.text}>{p.name}</span>
    </div>
  );
}

/**
 * The sessions table (Option B): the shared admin table look, one 64px row
 * per session that opens the drawer. Table semantics on a CSS grid; the
 * session's name is a real button stretched over the row. Phones turn each
 * row into a card of three lines.
 */
export function SessionTable({ rows, statusFilter, zone, now, openId, onOpen, rowRef }: Props) {
  return (
    <div
      role="table"
      aria-label={T.label}
      className={t.card}
      style={{ '--cols': COLUMNS } as CSSProperties}
    >
      <div role="rowgroup">
        <div role="row" className={t.head}>
          <span role="columnheader">{T.heads.session}</span>
          <span role="columnheader">{T.heads.mentee}</span>
          <span role="columnheader">{T.heads.mentor}</span>
          <span role="columnheader">{T.heads.when}</span>
          <span role="columnheader">{T.heads.status}</span>
          <span role="columnheader">{lastHead(statusFilter)}</span>
          <span aria-hidden />
        </div>
      </div>
      <div role="rowgroup">
        {rows.map((r) => {
          const on = r.id === openId;
          const title = sessionTitle(r);
          const tag = statusTag(r, now);
          const last = lastCell(r, now, zone);
          const when = whenText(r.startsAt, zone);
          return (
            <div key={r.id} role="row" className={cx(t.row, on && t.open)}>
              <div role="cell" className={t.names}>
                <span className={styles.line1}>
                  <button
                    ref={rowRef(r.id)}
                    type="button"
                    className={cx(t.opener, title.removed && t.removed)}
                    aria-label={T.open(title.text, r.mentee.name, r.mentor.name)}
                    aria-expanded={on}
                    onClick={() => onOpen(r.id)}
                  >
                    {title.text}
                  </button>
                  {/* Phones have no status column. Under one status tile the tile names
                      it, so the card shows that status's detail; under All it shows the
                      status itself, or "1 h" and "Never booked" would read alike. */}
                  {statusFilter ? (
                    <span
                      className={cx(styles.phoneOnly, styles.phoneLast, last.tone && t[last.tone])}
                    >
                      {last.text}
                    </span>
                  ) : (
                    <Tag tone={tag.tone} className={cx(t.pill, styles.phoneOnly, styles.phoneLast)}>
                      {tag.text}
                    </Tag>
                  )}
                </span>
                <span className={cx(t.sub, styles.id)}>{shortId(r.id)}</span>
                <span className={t.meta}>{T.pair(r.mentee.name, r.mentor.name)}</span>
                <span className={cx(t.meta, styles.phoneWhen)}>
                  {when} · <span className={styles.mono}>{shortId(r.id)}</span>
                </span>
              </div>
              <Person p={r.mentee} />
              <Person p={r.mentor} />
              <div role="cell" className={t.cell}>
                <span className={t.text}>{when}</span>
              </div>
              <div role="cell" className={t.cell}>
                <Tag tone={tag.tone} className={t.pill}>
                  {tag.text}
                </Tag>
              </div>
              <div role="cell" className={t.cell}>
                <span className={cx(t.text, last.tone && t[last.tone])}>{last.text}</span>
              </div>
              <span aria-hidden className={t.chevron}>
                <Icon name="chevron_right" size={20} />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
