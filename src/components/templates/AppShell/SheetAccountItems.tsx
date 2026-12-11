'use client';

import { useId, useState } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { NewDot, newUpdateName } from '@/components/atoms/NewDot/NewDot';
import {
  isMenuGroup,
  type AccountMenuGroup,
  type AccountMenuItem,
} from '@/components/molecules/AccountMenu/AccountMenu';
import { AccountMenuAction } from '@/components/molecules/AccountMenu/AccountMenuAction';
import { cx } from '@/lib/utils/cx';
import styles from './AppShell.module.css';

/**
 * The account items at the foot of the phone More sheet (AppShell.dc.html
 * `moreItems`, the `acct` rows). A group (Help) has no hover on a phone, so
 * tapping it expands its items in place, nested under it: a 20px spacer puts
 * each icon under the word "Help", and the rows are regular weight in ink-700
 * so they read as its children (owner, 2026-12-10).
 */
export function SheetAccountItems({
  items,
  onClose,
}: {
  items: AccountMenuItem[];
  /** The sheet closes as an item is picked. */
  onClose: () => void;
}) {
  return items.map((it) =>
    isMenuGroup(it) ? (
      <SheetGroup key={it.key} group={it} onClose={onClose} />
    ) : (
      <li key={it.key}>
        <AccountMenuAction
          item={it}
          place="more_sheet"
          className={cx(styles.sheetItem, it.danger && styles.sheetDanger)}
          onPick={onClose}
        >
          <Icon name={it.icon} size={20} />
          <span className={styles.sheetLabel}>{it.label}</span>
          {it.dot && <NewDot />}
        </AccountMenuAction>
      </li>
    ),
  );
}

function SheetGroup({ group, onClose }: { group: AccountMenuGroup; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  // The dot moves to the item it's about once the group is open (design `dot: helpNew && !openH`).
  const dot = !!group.dot && !open;
  return (
    <li>
      <button
        type="button"
        className={styles.sheetItem}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={dot ? newUpdateName(group.label, true) : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name={group.icon} size={20} />
        <span className={styles.sheetLabel}>{group.label}</span>
        {dot && <NewDot />}
        <Icon
          name={open ? 'expand_less' : 'expand_more'}
          size={20}
          className={styles.sheetChevron}
        />
      </button>
      {open && (
        <ul id={listId} className={styles.sheetList} aria-label={group.label}>
          {group.children.map((c) => (
            <li key={c.key}>
              <AccountMenuAction
                item={c}
                place="more_sheet"
                className={cx(styles.sheetItem, styles.sheetSub)}
                onPick={onClose}
              >
                <span className={styles.sheetIndent} aria-hidden />
                <Icon name={c.icon} size={20} />
                <span className={styles.sheetLabel}>{c.label}</span>
                {c.dot && <NewDot />}
              </AccountMenuAction>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
