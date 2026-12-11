'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import type { AccountMenuLeaf } from '@/components/molecules/AccountMenu/AccountMenu';
import { AccountMenuAction } from '@/components/molecules/AccountMenu/AccountMenuAction';
import { moveMenuFocus } from '@/lib/utils/focus';
import { useMediaQuery } from '@/lib/utils/useMediaQuery';
import { DESKTOP_BASE, EDGE_RIGHT, MOBILE_BASE, PHONE, sheetBottom } from './placement';
import styles from './FloatingHelp.module.css';

export type FloatingHelpMenuProps = {
  /** Whether the button is shown at all. */
  show: boolean;
  /**
   * The menu's items, in order (FloatingHelp.dc.html `menuItems`): pages,
   * new-tab pages or actions, drawn as the account menu draws them.
   */
  menu: AccountMenuLeaf[];
  /** Force the mobile treatment; defaults to a media-query check. */
  mobile?: boolean;
};

const TITLE = 'Help';

/**
 * FloatingHelp with `menu` (FloatingHelp.dc.html, Design decisions 2026-12-09
 * and -10): a 48px Help button in the corner, on both roles' screens, whose
 * menu is the way into Help. On every width it opens the small sheet above it,
 * holding the menu. WAI-ARIA menu button: the first item takes focus, arrows
 * move, Escape or Tab closes, and Escape gives focus back to the button.
 */
export function FloatingHelpMenu({ show, menu, mobile }: FloatingHelpMenuProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const isPhone = useMediaQuery(PHONE);
  const base = (mobile ?? isPhone) ? MOBILE_BASE : DESKTOP_BASE;

  useEffect(() => {
    if (open) itemRefs.current[0]?.focus();
  }, [open]);

  if (!show || menu.length === 0) return null;

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const onKey = (e: KeyboardEvent) => {
    if (
      moveMenuFocus(
        e,
        itemRefs.current.filter((x): x is HTMLElement => !!x),
      )
    )
      return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'Tab') close(false);
  };

  return (
    <>
      <button
        type="button"
        ref={buttonRef}
        className={styles.mini}
        style={{ right: EDGE_RIGHT, bottom: base }}
        // The page leaves room at its foot while this is shown (HelpCorner).
        data-help-corner=""
        aria-label={TITLE}
        title={TITLE}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="help" size={24} />
      </button>
      {open && (
        <>
          <div className={styles.scrim} onClick={() => close(false)} aria-hidden="true" />
          <div className={styles.sheet} style={{ right: EDGE_RIGHT, bottom: sheetBottom(base) }}>
            <span className={styles.sheetHead} aria-hidden="true">
              <Icon name="help" size={18} className={styles.glyph} />
              {TITLE}
            </span>
            <div
              id={menuId}
              role="menu"
              aria-label={TITLE}
              className={styles.menuList}
              onKeyDown={onKey}
            >
              {menu.map((it, k) => (
                <AccountMenuAction
                  key={it.key}
                  ref={(el) => {
                    itemRefs.current[k] = el;
                  }}
                  item={it}
                  place="corner"
                  menuItem
                  className={styles.menuItem}
                  onPick={(kind) => close(kind === 'action')}
                >
                  <Icon name={it.icon} size={20} className={styles.menuIcon} />
                  {it.label}
                </AccountMenuAction>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
