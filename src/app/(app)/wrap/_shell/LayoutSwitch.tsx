'use client';

import { useId } from 'react';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { WRAP_LAYOUTS, type WrapLayout } from './wrapLayout';
import styles from './LayoutSwitch.module.css';

/**
 * "Layout: Card / Wide", on a large screen only (below it the two look alike).
 * Two toggle buttons in a group named by its visible label: each a tab stop,
 * Enter or Space chooses, the pressed one is the layout in force.
 */
export function LayoutSwitch({
  layout,
  onChoose,
}: {
  layout: WrapLayout;
  onChoose: (layout: WrapLayout) => void;
}) {
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className={cx(styles.switch, layout === 'wide' && styles.atBottom)}
    >
      <span id={labelId} className={styles.label}>
        {C.layoutSwitch.label}
      </span>
      {WRAP_LAYOUTS.map((o) => (
        <button
          key={o}
          type="button"
          className={cx(styles.option, wrap.focus)}
          aria-pressed={layout === o}
          onClick={() => onChoose(o)}
        >
          {C.layoutSwitch[o]}
        </button>
      ))}
    </div>
  );
}
