'use client';

import { useId, type ReactNode, type RefObject } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import { IconButton } from '@/components/atoms/IconButton/IconButton';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { CardHeader } from '@/components/molecules/CardHeader/CardHeader';
import type { Illustration } from '@/components/molecules/EmptyState/EmptyState';
import { IconListItem } from '@/components/molecules/IconListItem/IconListItem';
import { LoadError, StateCard } from '@/components/molecules/StateCard/StateCard';
import styles from './EditableListCard.module.css';

export type EditableListRow = {
  id: string;
  title: string;
  meta?: string | null;
  /** Under the meta (a badge that moves there on phones). */
  under?: ReactNode;
  /** Before Edit and Delete (the same badge, beside the text). */
  aside?: ReactNode;
};

export type EditableListCopy = {
  title: string;
  sub: string;
  /** The header's Add, once there's a row. */
  add: string;
  emptyTitle: string;
  emptyBody: string;
  /** The empty state's Add; the header's words when absent. */
  emptyAdd?: string;
  /** Said by the status region while the list loads. */
  loading: string;
  loadError: string;
  loadErrorBody?: string;
  retry: string;
  edit: (title: string) => string;
  remove: (title: string) => string;
};

export type EditableListCardProps = {
  status: 'loading' | 'error' | 'ready';
  rows: EditableListRow[];
  copy: EditableListCopy;
  /** Each row's tile: blue for education, gold for awards (IconListItem). */
  icon: IconName;
  tone: 'blue' | 'gold';
  /** The empty state's and the failed read's picture. */
  illustration: Illustration;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onRetry: () => void;
  /** A retry is out: Try again shows busy (and stays focusable). */
  retrying?: boolean;
  /** Moves on each failed load, so a repeat failure is announced again. */
  errorKey?: number;
  /** Where focus lands when the control that had it is gone (a deleted row). */
  headingRef?: RefObject<HTMLHeadingElement | null>;
  /** The header's Add, for focus after the empty state's Add is gone. */
  addRef?: RefObject<HTMLButtonElement | null>;
};

/**
 * A Settings card that lists what someone has added, each row with Edit and
 * Delete (Mentee Settings.dc.html `isMEdu`, Mentor Settings.dc.html
 * `awardRows` / `noAwards`). Add sits in the header once there's a row, in
 * the empty state before. Loading and a failed load keep the header (ours:
 * the designs draw neither); the editing itself is the page's.
 */
export function EditableListCard({
  status,
  rows,
  copy,
  icon,
  tone,
  illustration,
  onAdd,
  onEdit,
  onDelete,
  onRetry,
  retrying = false,
  errorKey = 0,
  headingRef,
  addRef,
}: EditableListCardProps) {
  const headingId = useId();
  const filled = status === 'ready' && rows.length > 0;
  return (
    <section className={styles.card} aria-labelledby={headingId}>
      <CardHeader
        className={styles.head}
        id={headingId}
        headingRef={headingRef}
        title={copy.title}
        sub={copy.sub}
        action={
          filled && (
            <Button ref={addRef} variant="text" size="small" icon="add" onClick={onAdd}>
              {copy.add}
            </Button>
          )
        }
      />
      {/* Always in the page, so what lands in it is read out. */}
      <p role="status" className="sr-only">
        {status === 'loading' && copy.loading}
        {status === 'error' && (
          <span key={errorKey}>
            {copy.loadError}
            {copy.loadErrorBody && ` ${copy.loadErrorBody}`}
          </span>
        )}
      </p>
      {status === 'loading' ? (
        <div aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className={styles.skeletonRow}>
              <Skeleton width="40px" height="40px" radius="lg" />
              <div className={styles.skeletonText}>
                <Skeleton width="45%" height="16px" />
                <Skeleton width="60%" height="14px" />
              </div>
            </div>
          ))}
        </div>
      ) : status === 'error' ? (
        // Error before empty: a failed load never reads as "nothing saved".
        // Announced by the status region above, not by this block.
        <div className={styles.state}>
          <LoadError
            illustration={illustration}
            title={copy.loadError}
            body={copy.loadErrorBody}
            retryLabel={copy.retry}
            onRetry={onRetry}
            retrying={retrying}
          />
        </div>
      ) : rows.length === 0 ? (
        <div className={styles.state}>
          <StateCard
            illustration={illustration}
            title={copy.emptyTitle}
            body={copy.emptyBody}
            actions={
              <Button variant="primary" size="medium" onClick={onAdd}>
                {copy.emptyAdd ?? copy.add}
              </Button>
            }
          />
        </div>
      ) : (
        <ul className={styles.list}>
          {rows.map((r) => (
            <IconListItem
              key={r.id}
              as="li"
              variant="setting"
              className={styles.row}
              icon={icon}
              tone={tone}
              title={r.title}
              meta={r.meta}
              under={r.under}
              trailing={
                <>
                  {r.aside}
                  <div className={styles.actions}>
                    <IconButton
                      icon="edit"
                      size="sm"
                      shape="square"
                      aria-label={copy.edit(r.title)}
                      onClick={() => onEdit(r.id)}
                    />
                    <IconButton
                      icon="delete"
                      size="sm"
                      shape="square"
                      tone="danger"
                      aria-label={copy.remove(r.title)}
                      onClick={() => onDelete(r.id)}
                    />
                  </div>
                </>
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
}
