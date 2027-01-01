'use client';

import { useState, type ComponentProps } from 'react';
import { cx } from '@/lib/utils/cx';
import styles from './Tabs.module.css';

type TabPanelProps = Omit<ComponentProps<'div'>, 'id' | 'role' | 'hidden'> & {
  /** The id its tab's `panelId` names; the tab is `${id}-tab`. */
  id: string;
  /** Its tab is the selected one. */
  active: boolean;
  /**
   * Once shown, stays in the page, hidden, while another tab shows, so whatever
   * is being edited in it (a draft, an open editor, a scroll position) is still
   * there on coming back. Before its tab is first chosen there is nothing to
   * keep, so it isn't in the page: it neither fetches nor loads code. Use it for any panel that can hold an edit: a tab switch
   * never drops work, and never asks first (product, 2026-10-01).
   */
  keepMounted?: boolean;
};

/**
 * One tab's panel (WAI-ARIA tabs): labelled by its tab. Unless `keepMounted`,
 * it's rendered only while selected; with it, from the first time on. Other div props (a ref, `tabIndex={0}`
 * for a panel with nothing focusable in it) pass through.
 *
 * In a kept panel: focus a control only once it shows (`focusIfShown`,
 * lib/utils/focus), and say async outcomes (a save failing) in a live region
 * outside it; a hidden panel is neither seen nor heard.
 */
export function TabPanel({
  id,
  active,
  keepMounted = false,
  className,
  children,
  ...rest
}: TabPanelProps) {
  const [shown, setShown] = useState(active);
  if (active && !shown) setShown(true);
  if (!active && !(keepMounted && shown)) return null;
  return (
    <div
      {...rest}
      role="tabpanel"
      id={id}
      aria-labelledby={`${id}-tab`}
      hidden={!active}
      className={cx(styles.panel, className)}
    >
      {children}
    </div>
  );
}
