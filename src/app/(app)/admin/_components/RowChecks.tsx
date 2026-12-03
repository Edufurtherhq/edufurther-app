'use client';

import { useEffect, useRef } from 'react';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { cx } from '@/lib/utils/cx';
import styles from './AdminTable.module.css';

/** One id in or out of the checked list. */
export const toggleId = (checked: readonly string[], id: string) =>
  checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id];

/**
 * Select all over the rows on screen: all of them in, or all of them out.
 * A check on a row the list doesn't show now (search, filters) stays, as the
 * admin never unchecked it.
 */
export function toggleAllIds(checked: readonly string[], shown: readonly string[]) {
  const allOn = shown.length > 0 && shown.every((id) => checked.includes(id));
  const hidden = checked.filter((id) => !shown.includes(id));
  return allOn ? hidden : [...hidden, ...shown];
}

/**
 * The header's select-all box (Admin.dc.html, Admin Thank-you videos.dc.html):
 * ticked when every row on screen is, part-ticked when some are.
 */
export function SelectAllCheck({
  total,
  picked,
  label,
  onToggle,
  className,
}: {
  total: number;
  picked: number;
  label: string;
  onToggle: () => void;
  className?: string;
}) {
  const all = total > 0 && picked === total;
  const ref = useRef<HTMLInputElement>(null);
  // Some but not all: only settable from script.
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = picked > 0 && !all;
  }, [picked, all]);
  return (
    <span role="columnheader" className={cx(styles.headCheck, className)}>
      <label className={styles.check}>
        <Checkbox ref={ref} size={18} checked={all} onChange={onToggle} aria-label={label} />
      </label>
    </span>
  );
}

/** A row's box: a 44px target around an 18px box, above the row's stretched button. */
export function RowCheck({
  checked,
  label,
  onToggle,
  className,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <span role="cell" className={className}>
      <label className={styles.check}>
        <Checkbox size={18} checked={checked} onChange={onToggle} aria-label={label} />
      </label>
    </span>
  );
}
