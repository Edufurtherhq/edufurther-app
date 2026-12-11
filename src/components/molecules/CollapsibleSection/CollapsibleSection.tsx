'use client';

import { useId, useState, type ReactNode, type Ref } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Tag } from '@/components/atoms/Tag/Tag';
import { cx } from '@/lib/utils/cx';
import styles from './CollapsibleSection.module.css';

export type CollapsibleChipTone = 'neutral' | 'warning' | 'danger';

type CollapsibleSectionProps = {
  title: string;
  /** Shown under the title only while closed. */
  summary?: string;
  chip?: string;
  chipTone?: CollapsibleChipTone;
  /** Where it starts; turning on later (hours turning invalid, say) opens it again. */
  defaultOpen?: boolean;
  /** Focusing the heading (a page sending the user to it) opens the section. */
  openOnFocus?: boolean;
  /**
   * Controlled: the caller owns whether it is open (an accordion where opening
   * one closes the other, Help.dc.html Browse by topic). With it, defaultOpen
   * is ignored and every open or close goes through onOpenChange.
   */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 3 under a page section's h2 (Help's topics); the design draws h2. */
  headingLevel?: 2 | 3;
  /** Takes focus when a control that had it goes away (a page's save bar). */
  headingRef?: Ref<HTMLHeadingElement>;
  /** The section element (a caller that swaps it for another layout follows focus with it). */
  ref?: Ref<HTMLElement>;
  className?: string;
  children: ReactNode;
};

/**
 * CollapsibleSection.dc.html: a card whose header (title, status chip, and a
 * summary while closed) opens and closes the body. The body stays mounted
 * while closed, so a draft and its focus survive a close.
 */
export function CollapsibleSection({
  title,
  summary,
  chip,
  chipTone = 'neutral',
  defaultOpen = false,
  openOnFocus = false,
  open: openProp,
  onOpenChange,
  headingLevel = 2,
  headingRef,
  ref,
  className,
  children,
}: CollapsibleSectionProps) {
  const id = useId();
  const [state, setState] = useState({ open: defaultOpen, from: defaultOpen });
  // Only ever opens by itself: closing mid-edit would hide the control in use.
  if (state.from !== defaultOpen) setState({ open: state.open || defaultOpen, from: defaultOpen });
  const open = openProp ?? state.open;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setState({ ...state, open: next });
    onOpenChange?.(next);
  };
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  const showSummary = !open && !!summary;

  return (
    <section ref={ref} aria-labelledby={`${id}-title`} className={cx(styles.section, className)}>
      <Heading
        ref={headingRef}
        tabIndex={-1}
        className={styles.heading}
        onFocus={(e) => {
          if (openOnFocus && !open && e.target === e.currentTarget) setOpen(true);
        }}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-body`}
          aria-labelledby={`${id}-title`}
          aria-describedby={
            [chip && `${id}-chip`, showSummary && `${id}-summary`].filter(Boolean).join(' ') ||
            undefined
          }
          className={styles.header}
          onClick={() => setOpen(!open)}
        >
          <span className={styles.text}>
            <span className={styles.titleRow}>
              <span id={`${id}-title`} className={styles.title}>
                {title}
              </span>
              {chip && (
                <span id={`${id}-chip`} className={styles.chip}>
                  <Tag tone={chipTone} shape="rect">
                    {chip}
                  </Tag>
                </span>
              )}
            </span>
            {showSummary && (
              <span id={`${id}-summary`} className={styles.summary}>
                {summary}
              </span>
            )}
          </span>
          <Icon
            name="expand_more"
            size={24}
            className={cx(styles.chevron, open && styles.chevronOpen)}
          />
        </button>
      </Heading>
      <div id={`${id}-body`} hidden={!open} className={styles.body}>
        {children}
      </div>
    </section>
  );
}
