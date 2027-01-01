'use client';

import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { useDismiss } from '@/lib/utils/useDismiss';
import styles from './PopoverPanel.module.css';

export type PopoverPanelProps = {
  /** The dialog's name: the panel's heading. */
  title: string;
  /** Put on the trigger's `aria-controls`. */
  id: string;
  /** The button that opened it: a click on it isn't "outside", and focus comes back to it. */
  triggerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  /**
   * For reading: text, links, buttons. Nothing that portals its own focusable
   * part (a Select's list): focus moving there reads as leaving, and closes it.
   */
  children: ReactNode;
  /** Which edge of the trigger the panel lines up with. */
  align?: 'start' | 'end';
  /** As wide as the positioned box it opens in (a card), not the usual 360px. */
  fill?: boolean;
};

/**
 * The reading panel under a button: a non-modal dialog that closes on Escape, a
 * press outside or focus leaving it. `templates/Popover` adds the phone sheet;
 * a card, which can't hold a sheet, uses this directly (MentorCard's "+N"). The
 * caller wraps the trigger and this in a `position: relative` box.
 *
 * Focus moves into the panel, and when it closes with focus inside (Escape, or
 * an action that closes it) focus goes back to the trigger. A trigger that can
 * itself disappear is the caller's to cover (AlertsButton's `fallbackFocus`).
 */
export function PopoverPanel({
  title,
  id,
  triggerRef,
  onClose,
  children,
  align = 'start',
  fill,
}: PopoverPanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Whether focus is in the panel, so closing knows to hand it back. Read at
  // cleanup, when the panel has already left the page and can't be asked.
  const focusInside = useRef(false);

  const onEscape = useDismiss(true, [ref, triggerRef], (why) => {
    // A press puts focus where it lands: don't pull it back to the trigger.
    if (why === 'outside') focusInside.current = false;
    onClose();
  });

  // Shift+Tab lands on the trigger with the panel still open: Escape closes it from there too.
  useEffect(() => {
    const trigger = triggerRef.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    trigger?.addEventListener('keydown', onKey);
    return () => trigger?.removeEventListener('keydown', onKey);
  }, [triggerRef, onClose]);
  useEffect(() => {
    const trigger = triggerRef.current;
    ref.current?.focus({ preventScroll: true });
    return () => {
      // Closed with focus inside (Escape, an action in it): the panel is gone,
      // so focus would fall to the page. A trigger that went too has nothing to take it.
      if (focusInside.current && trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [triggerRef]);

  return (
    <div
      ref={ref}
      id={id}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      className={styles.panel}
      data-align={fill ? undefined : align}
      data-fill={fill || undefined}
      onKeyDown={onEscape}
      onFocus={() => {
        focusInside.current = true;
      }}
      onBlur={(e) => {
        const to = e.relatedTarget as Node | null;
        // No target: the window lost focus, or the panel is leaving; either way it comes back.
        if (!to || ref.current?.contains(to)) return;
        focusInside.current = false;
        // Tabbing out closes it (back to the trigger keeps it open); a click
        // elsewhere is the pointer listener's.
        if (!triggerRef.current?.contains(to)) onClose();
      }}
    >
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      {children}
    </div>
  );
}
