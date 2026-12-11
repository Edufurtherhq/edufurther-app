'use client';

import Link from 'next/link';
import type { ReactNode, Ref } from 'react';
import { ExternalLink } from '@/components/atoms/ExternalLink/ExternalLink';
import { newUpdateName } from '@/components/atoms/NewDot/NewDot';
import type { AccountMenuLeaf, AccountMenuPlace } from './AccountMenu';

type AccountMenuActionProps = {
  item: AccountMenuLeaf;
  /** Where it's drawn, passed to the item's `onPick`. */
  place: AccountMenuPlace;
  className?: string;
  /** The account menu's roving focus; the More sheet passes none. */
  ref?: Ref<HTMLElement>;
  /** `menuitem` in the desktop menu (roving tabindex -1); plain rows in the More sheet. */
  menuItem?: boolean;
  /** Called on a press, before an action runs: `action` for a button, `link` for a link. */
  onPick: (kind: 'link' | 'action') => void;
  children: ReactNode;
};

/**
 * One account item, wherever the account items are drawn (the rail's menu, its
 * Help submenu, the phone More sheet): an in-app link through next/link (no
 * full reload, review of #61), a new-tab link, or an action button. One place
 * decides which, so the menu and the sheet can't drift.
 */
export function AccountMenuAction({
  item,
  place,
  className,
  ref,
  menuItem = false,
  onPick: done,
  children,
}: AccountMenuActionProps) {
  const a11y = menuItem ? { role: 'menuitem', tabIndex: -1 } : {};
  const onPick = (kind: 'link' | 'action') => {
    item.onPick?.(place);
    done(kind);
  };
  // The dot is decorative; the name says it (NewDot).
  const name = item.dot ? newUpdateName(item.label, true) : undefined;
  if (item.href !== undefined && !item.external) {
    return (
      <Link
        ref={ref as Ref<HTMLAnchorElement>}
        {...a11y}
        aria-label={name}
        className={className}
        href={item.href}
        onClick={() => onPick('link')}
      >
        {children}
      </Link>
    );
  }
  if (item.href !== undefined) {
    return (
      <ExternalLink
        ref={ref as Ref<HTMLAnchorElement>}
        {...a11y}
        className={className}
        href={item.href}
        label={name ?? item.label}
        newTab={!item.sameTab}
        onClick={() => onPick('link')}
      >
        {children}
      </ExternalLink>
    );
  }
  const run = item.onSelect;
  return (
    <button
      ref={ref as Ref<HTMLButtonElement>}
      type="button"
      {...a11y}
      aria-label={name}
      className={className}
      onClick={() => {
        onPick('action');
        run();
      }}
    >
      {children}
    </button>
  );
}
