'use client';

import type { RefObject } from 'react';
import { EditableListCard } from '@/components/organisms/EditableListCard/EditableListCard';
import { EDUCATION_COPY, SETTINGS_COPY } from '@/lib/copy/settings';
import { educationMeta, educationTitle, type EducationRow } from '@/lib/utils/educationLine';
import styles from './EducationList.module.css';

type Props = {
  status: 'loading' | 'error' | 'ready';
  rows: EducationRow[];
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
  /** The header's "Add education", for focus after the empty state's Add is gone. */
  addRef?: RefObject<HTMLButtonElement | null>;
  /** Whose list: a mentor's words differ (Mentor Settings.dc.html); a mentee's by default. */
  copy?: Partial<Record<'sub' | 'emptyTitle' | 'emptyBody', string>>;
};

/**
 * Settings › Education (Mentee Settings.dc.html `isMEdu`, menteeTabs=split):
 * the shared editable list card, a row per degree.
 */
export function EducationList({ rows, copy, ...card }: Props) {
  return (
    <div className={styles.wrap}>
      <EditableListCard
        {...card}
        icon="school"
        tone="blue"
        illustration="forms"
        rows={rows.map((r) => ({ id: r.id, title: educationTitle(r), meta: educationMeta(r) }))}
        copy={{
          ...EDUCATION_COPY,
          ...copy,
          loadError: SETTINGS_COPY.loadError,
          loadErrorBody: SETTINGS_COPY.loadErrorBody,
          retry: SETTINGS_COPY.retry,
        }}
      />
    </div>
  );
}
