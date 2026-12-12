'use client';

import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { WrapLayout } from './wrapLayout';
import styles from './LayoutSwitch.module.css';

const OPTIONS: readonly WrapLayout[] = ['card', 'wide'];

/**
 * "Layout: Card / Wide", for the team comparing the letter's two layouts.
 * Shown only where ?wrapLayout= works (staging, dev, an admin in Preview as
 * user). TEMPORARY: deleted with the layout switch (wrapLayout.ts).
 */
export function LayoutSwitch({
  layout,
  onChoose,
}: {
  layout: WrapLayout;
  onChoose: (layout: WrapLayout) => void;
}) {
  return (
    <div
      role="group"
      aria-label={C.layoutSwitch.label}
      className={cx(styles.switch, layout === 'wide' && styles.atBottom)}
    >
      <span className={styles.label} aria-hidden>
        {C.layoutSwitch.label}
      </span>
      {OPTIONS.map((o) => (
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
