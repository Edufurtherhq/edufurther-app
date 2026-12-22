'use client';

import type { RefObject } from 'react';
import { Badge } from '@/components/atoms/Badge/Badge';
import { EditableListCard } from '@/components/organisms/EditableListCard/EditableListCard';
import { MENTOR_EXPERTISE_COPY as C } from '@/lib/copy/mentorSettings';
import type { AwardFunding } from '@/types/mentor';
import styles from './MentorExpertise.module.css';

export type AwardRow = {
  id: string;
  title: string;
  /** "Awarded by … · 2021", as the profile shows it; null when there's nothing to add. */
  meta: string | null;
  funding: AwardFunding | null;
};

type AwardListProps = {
  status: 'loading' | 'error' | 'ready';
  rows: AwardRow[];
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
  /** The header's "Add award", for focus after the empty state's Add is gone. */
  addRef?: RefObject<HTMLButtonElement | null>;
};

const COPY = {
  title: C.awardsTitle,
  sub: C.awardsSub,
  add: C.addAward,
  emptyTitle: C.awardsEmptyTitle,
  emptyBody: C.awardsEmptyBody,
  emptyAdd: C.addFirstAward,
  loading: C.awardsLoading,
  loadError: C.loadError,
  retry: C.retry,
  edit: C.editAward,
  remove: C.deleteAward,
};

/**
 * "Scholarships and awards" (Mentor Settings.dc.html `awardRows` /
 * `noAwards`): the shared editable list card, a row per award with its
 * funding badge, beside the text as drawn and under it on phones.
 */
export function AwardList({ rows, ...card }: AwardListProps) {
  const badge = (r: AwardRow, where: 'under' | 'aside') =>
    r.funding && (
      <Badge
        type="accent"
        color="green"
        size="sm"
        className={where === 'under' ? styles.badgeBelow : styles.badgeBeside}
      >
        {C.funding[r.funding]}
      </Badge>
    );
  return (
    <EditableListCard
      {...card}
      icon="workspace_premium"
      tone="gold"
      illustration="favorites"
      copy={COPY}
      rows={rows.map((r) => ({
        id: r.id,
        title: r.title,
        meta: r.meta,
        under: badge(r, 'under'),
        aside: badge(r, 'aside'),
      }))}
    />
  );
}
