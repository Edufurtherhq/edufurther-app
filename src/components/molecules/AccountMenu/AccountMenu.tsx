'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { CreditsSummary } from '@/components/molecules/CreditsSummary/CreditsSummary';
import { Icon } from '@/components/atoms/Icon/Icon';
import { NewDot, newUpdateName } from '@/components/atoms/NewDot/NewDot';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import type { CoverKey } from '@/lib/utils/cover';
import type { CreditsView } from '@/lib/utils/credits';
import { cx } from '@/lib/utils/cx';
import { moveMenuFocus } from '@/lib/utils/focus';
import { AccountMenuAction } from './AccountMenuAction';
import styles from './AccountMenu.module.css';

/** One account action: a page, a new-tab page, or something to run. */
export type AccountMenuLeaf = {
  key: string;
  label: string;
  icon: IconName;
  /** Destructive (Logout): red, after a divider (AppShell.dc.html). */
  danger?: boolean;
  /** The "new update" dot (AppShell.dc.html `helpNew`, on What's new). */
  dot?: boolean;
  /** Told where it was picked (analytics: `help_opened`), before it goes. */
  onPick?: (place: AccountMenuPlace) => void;
} & (
  | {
      href: string;
      /** Not an app page: a new tab, or with `sameTab` (a `mailto:`) this tab. */
      external?: boolean;
      sameTab?: boolean;
      onSelect?: never;
    }
  | { onSelect: () => void; href?: never }
);

/** Where an account item was picked: the rail's menu, the phone More sheet, the corner Help menu. */
export type AccountMenuPlace = 'account_menu' | 'more_sheet' | 'corner';

/**
 * An item that holds others (AppShell.dc.html Help): a submenu on the rail, a
 * row that expands in place in the phone More sheet.
 */
export type AccountMenuGroup = {
  key: string;
  label: string;
  icon: IconName;
  /** The dot on the group itself: one of its items has news (`helpNew`). */
  dot?: boolean;
  children: AccountMenuLeaf[];
};

export type AccountMenuItem = AccountMenuLeaf | AccountMenuGroup;

export function isMenuGroup(it: AccountMenuItem): it is AccountMenuGroup {
  return 'children' in it;
}

type AccountMenuProps = {
  /**
   * The viewer as the button shows them: their photo (cropped at `focus`), else
   * their initials on their cover colour's deep tone, as on their profile.
   */
  avatar: {
    initials: string;
    src?: string | null;
    focus?: { x: number; y: number } | null;
    cover: CoverKey;
  };
  items: AccountMenuItem[];
  /**
   * A mentee's credits, at the top of the menu (AppShell.dc.html creditMenu).
   * Outside the role="menu" list: it's text and a link, not a menu item.
   */
  credits?: { view: CreditsView; onHowItWorks: () => void };
  /** Mentors' menu: 136px, not 212px (AppShell.dc.html `menuW`, grouped rail). */
  narrow?: boolean;
};

/** AppShell.dc.html `subSoon(true, 150)` / `subSoon(false, 300)`: hover opens late, leaving closes later. */
const SUB_OPEN_MS = 150;
const SUB_CLOSE_MS = 300;

/**
 * Account avatar + menu at the foot of the side rail (AppShell.dc.html: 36px
 * circle on the viewer's colour, menu 212px wide or 136px for mentors, 36px
 * items, Logout red after a divider). The photo is ours: the design draws the
 * initial only.
 * WAI-ARIA menu button: arrows / Home / End move, Escape and Tab close, focus
 * returns to the button. A group (Help) opens its submenu beside the menu on
 * hover (150 ms; it closes 300 ms after the pointer leaves), on click, or with
 * Enter, Space or the right arrow; the left arrow or Escape closes it and focus
 * goes back to the group's row.
 */
export function AccountMenu({ avatar, items, credits, narrow }: AccountMenuProps) {
  // A dot inside the menu (What's new) shows on the avatar too, so it's seen
  // without opening the menu (owner 2026-12-11).
  const anyDot = items.some((i) => i.dot);
  const [open, setOpen] = useState(false);
  // The open submenu's group key; one at a time.
  const [sub, setSub] = useState<string | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const subRefs = useRef<(HTMLElement | null)[]>([]);
  const groupRefs = useRef<Record<string, HTMLElement | null>>({});
  const subTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const focusSub = useRef(false);
  const menuId = useId();
  const subId = useId();

  useEffect(() => {
    if (open) itemRefs.current[0]?.focus();
  }, [open]);

  // Opened from the keyboard: focus its first item once it's drawn.
  useEffect(() => {
    if (sub && focusSub.current) subRefs.current[0]?.focus();
    focusSub.current = false;
  }, [sub]);

  useEffect(() => () => clearTimeout(subTimer.current), []);

  const subSoon = (key: string | null, ms: number) => {
    clearTimeout(subTimer.current);
    subTimer.current = setTimeout(() => setSub(key), ms);
  };

  const close = (refocus: boolean) => {
    clearTimeout(subTimer.current);
    setSub(null);
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const onPick = (kind: 'link' | 'action') => close(kind === 'action');

  const live = (refs: (HTMLElement | null)[]) => refs.filter((x): x is HTMLElement => !!x);

  const onMenuKey = (e: KeyboardEvent) => {
    if (moveMenuFocus(e, live(itemRefs.current))) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'Tab') close(false);
  };

  const closeSub = (refocus: boolean) => {
    clearTimeout(subTimer.current);
    const key = sub;
    setSub(null);
    if (refocus && key) groupRefs.current[key]?.focus();
  };

  const onSubKey = (e: KeyboardEvent) => {
    if (moveMenuFocus(e, live(subRefs.current))) return;
    if (e.key === 'ArrowLeft' || e.key === 'Escape') {
      e.preventDefault();
      // The account menu stays open: only the submenu closes.
      e.stopPropagation();
      closeSub(true);
    } else if (e.key === 'Tab') close(false);
  };

  const openGroup = items.find((it): it is AccountMenuGroup => isMenuGroup(it) && it.key === sub);

  return (
    // The person's name, photo and credits are never in a session replay (PRD 30).
    <div className={styles.root} data-no-replay="">
      {open && <div className={styles.backdrop} aria-hidden onClick={() => close(false)} />}
      {open && (
        <div className={cx(styles.menu, narrow && styles.narrow)}>
          <div id={menuId} role="menu" aria-label="Account" onKeyDown={onMenuKey}>
            {credits && (
              <CreditsSummary
                credits={credits.view}
                onHowItWorks={() => {
                  close(true);
                  credits.onHowItWorks();
                }}
                asMenuItem={{
                  ref: (el) => {
                    itemRefs.current[0] = el;
                  },
                }}
              />
            )}
            {items.map((it, k) => {
              // The credits item, when there is one, comes first.
              const at = k + (credits ? 1 : 0);
              const ref = (el: HTMLElement | null) => {
                itemRefs.current[at] = el;
              };
              if (isMenuGroup(it)) {
                const expanded = sub === it.key;
                return (
                  <button
                    key={it.key}
                    ref={(el) => {
                      ref(el);
                      groupRefs.current[it.key] = el;
                    }}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    aria-haspopup="menu"
                    aria-expanded={expanded}
                    aria-controls={expanded ? subId : undefined}
                    aria-label={it.dot ? newUpdateName(it.label, true) : undefined}
                    className={cx(styles.item, expanded && styles.itemOpen)}
                    onClick={() => {
                      clearTimeout(subTimer.current);
                      setSub(expanded ? null : it.key);
                    }}
                    onMouseEnter={() => subSoon(it.key, SUB_OPEN_MS)}
                    onMouseLeave={() => subSoon(null, SUB_CLOSE_MS)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        clearTimeout(subTimer.current);
                        focusSub.current = true;
                        setSub(it.key);
                        // Already open (a hover): the effect won't run again.
                        if (expanded) subRefs.current[0]?.focus();
                      }
                    }}
                  >
                    <Icon name={it.icon} size={16} />
                    <span className={styles.label}>{it.label}</span>
                    {it.dot && <NewDot />}
                    <Icon name="chevron_right" size={16} className={styles.chevron} />
                  </button>
                );
              }
              return (
                <AccountMenuAction
                  key={it.key}
                  ref={ref}
                  item={it}
                  place="account_menu"
                  menuItem
                  className={cx(styles.item, it.danger && styles.danger)}
                  onPick={onPick}
                >
                  <Icon name={it.icon} size={16} />
                  <span className={styles.label}>{it.label}</span>
                  {it.dot && <NewDot />}
                </AccountMenuAction>
              );
            })}
          </div>
          {openGroup && (
            <div
              id={subId}
              role="menu"
              aria-label={openGroup.label}
              className={styles.submenu}
              onKeyDown={onSubKey}
              onMouseEnter={() => clearTimeout(subTimer.current)}
              onMouseLeave={() => subSoon(null, SUB_CLOSE_MS)}
            >
              {openGroup.children.map((c, k) => (
                <AccountMenuAction
                  key={c.key}
                  ref={(el) => {
                    subRefs.current[k] = el;
                  }}
                  item={c}
                  place="account_menu"
                  menuItem
                  className={styles.item}
                  onPick={onPick}
                >
                  <Icon name={c.icon} size={16} />
                  <span className={styles.label}>{c.label}</span>
                  {c.dot && <NewDot />}
                </AccountMenuAction>
              ))}
            </div>
          )}
        </div>
      )}
      <button
        ref={buttonRef}
        type="button"
        className={styles.avatar}
        aria-label={newUpdateName('Account menu', anyDot)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? close(false) : setOpen(true))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Avatar
          size="nav"
          initials={avatar.initials}
          tone={avatar.cover}
          src={avatar.src}
          focus={avatar.focus}
          alt=""
        />
        {anyDot && <NewDot className={styles.avatarDot} />}
      </button>
    </div>
  );
}
