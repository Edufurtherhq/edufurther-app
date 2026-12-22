import { forwardRef, type ReactNode } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { cx } from '@/lib/utils/cx';
import styles from './RemovableChip.module.css';

type RemovableChipProps = {
  /** What the chip holds: a school, a day, a language. */
  children: ReactNode;
  /** The ×'s name, e.g. "Remove Lagos Business School". */
  removeLabel: string;
  onRemove: () => void;
  /**
   * sm — 24px, inside a field's box (LanguagePicker).
   * md — 28px, on a tinted panel (BlockedDatesPanel).
   * lg — 32px, a list of picks (SchoolChips).
   */
  size?: 'sm' | 'md' | 'lg';
  /** fill — blue-50. outline — white with a blue-100 hairline, for a blue-50 panel. */
  tone?: 'fill' | 'outline';
  /** A save is running: the × waits. aria-disabled, never disabled, so focus stays on it. */
  busy?: boolean;
  /** `li` inside a list of chips; `span` inline. */
  as?: 'li' | 'span';
};

/**
 * A chip with a label and a × that removes it (Mentee Settings `gSchools`,
 * Calendar v2 blocked dates, ProfileItemModal languages). A long label stays
 * on one line, cut short; the × names the whole thing. The ref is the ×, so
 * the owner can move focus to the next chip once one goes. Each × carries
 * `data-remove` for that.
 */
export const RemovableChip = forwardRef<HTMLButtonElement, RemovableChipProps>(
  function RemovableChip(
    { children, removeLabel, onRemove, size = 'lg', tone = 'fill', busy, as: Tag = 'span' },
    ref,
  ) {
    return (
      <Tag className={cx(styles.chip, styles[size], styles[tone])}>
        <span className={styles.label}>{children}</span>
        <button
          ref={ref}
          type="button"
          data-remove
          className={styles.remove}
          aria-label={removeLabel}
          aria-disabled={busy || undefined}
          onClick={() => {
            if (!busy) onRemove();
          }}
        >
          <Icon name="close" size={size === 'lg' ? 16 : 14} />
        </button>
      </Tag>
    );
  },
);
