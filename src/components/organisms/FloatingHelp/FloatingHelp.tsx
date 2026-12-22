'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { IconButton } from '@/components/atoms/IconButton/IconButton';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import { useMediaQuery } from '@/lib/utils/useMediaQuery';
import { FloatingHelpMenu, type FloatingHelpMenuProps } from './FloatingHelpMenu';
import { DESKTOP_BASE, EDGE_RIGHT, MOBILE_BASE, PHONE, sheetBottom } from './placement';
import styles from './FloatingHelp.module.css';

type FloatingHelpNudgeProps = {
  /** Whether the nudge is shown at all (e.g. gate on a configured URL). */
  show: boolean;
  title: string;
  /** The pill's action label. */
  label: string;
  /** The sheet's action label; defaults to `label`. */
  sheetLabel?: string;
  body: string;
  icon?: IconName;
  /** The action opens an external page in a new tab (trail icon → open_in_new). */
  external?: boolean;
  onAction: () => void;
  /** Force the mobile treatment; defaults to a media-query check. */
  mobile?: boolean;
  menu?: never;
};

type FloatingHelpProps = FloatingHelpNudgeProps | FloatingHelpMenuProps;

/**
 * A fixed bottom-right help nudge (FloatingHelp.dc.html). Shared so the mentee
 * home ("Talk to us") and other screens use one element. It sits still — it does
 * NOT reposition on scroll (the design's scroll-driven lift read as "dancing"
 * and pulled attention on this short page, product 2026-10-15) — and can be
 * dismissed to an icon, which on a phone opens a small sheet.
 * With `menu` (design `menu`, off by default): the corner Help button, whose
 * menu is the way into Help (FloatingHelpMenu).
 */
export function FloatingHelp(props: FloatingHelpProps) {
  return props.menu ? <FloatingHelpMenu {...props} /> : <FloatingHelpNudge {...props} />;
}

function FloatingHelpNudge({
  show,
  title,
  label,
  sheetLabel,
  body,
  icon = 'support_agent',
  external = false,
  onAction,
  mobile,
}: FloatingHelpNudgeProps) {
  const [dismissed, setDismissed] = useState(false);
  const [sheet, setSheet] = useState(false);
  const sheetId = useId();
  const miniRef = useRef<HTMLButtonElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const focusSkip = useRef(true);

  // The app detects phones by media query (it never sets the dc.html's
  // `data-ef-mobile`); `mobile` is a test/override.
  const isPhone = useMediaQuery(PHONE);
  const mob = mobile ?? isPhone;

  // Escape closes the sheet and returns focus to the icon that opened it.
  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setSheet(false);
      miniRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheet]);

  // Dismiss/restore swaps which control is mounted; move focus to its replacement
  // so a keyboard user isn't dropped to <body>. Skip the first run so focus is
  // never stolen on mount.
  useEffect(() => {
    if (focusSkip.current) {
      focusSkip.current = false;
      return;
    }
    if (dismissed) miniRef.current?.focus();
    else actionRef.current?.focus();
  }, [dismissed]);

  if (!show) return null;

  // --bottom-chrome-h carries the safe area on phones; env() is 0 on desktop.
  const base = mob ? MOBILE_BASE : DESKTOP_BASE;
  const pos = {
    right: EDGE_RIGHT,
    bottom: base,
  };
  const trail: IconName = external ? 'open_in_new' : 'arrow_forward';

  const fire = () => {
    setSheet(false);
    onAction();
  };

  if (dismissed) {
    const miniLabel = mob ? title : `Show “${title}”`;
    return (
      <>
        <button
          type="button"
          ref={miniRef}
          className={styles.mini}
          style={pos}
          aria-label={miniLabel}
          aria-expanded={mob ? sheet : undefined}
          aria-controls={mob ? sheetId : undefined}
          title={miniLabel}
          onClick={() => (mob ? setSheet((s) => !s) : setDismissed(false))}
        >
          <Icon name={icon} size={24} />
        </button>
        {sheet && (
          <>
            <div
              className={styles.scrim}
              onClick={() => {
                setSheet(false);
                miniRef.current?.focus();
              }}
              aria-hidden="true"
            />
            <div
              id={sheetId}
              className={styles.sheet}
              style={{
                right: EDGE_RIGHT,
                bottom: sheetBottom(base),
              }}
            >
              <span className={styles.sheetHead}>
                <Icon name={icon} size={18} className={styles.glyph} />
                {title}
              </span>
              <span className={styles.sheetBody}>{body}</span>
              <button type="button" className={styles.sheetAction} onClick={fire}>
                {sheetLabel ?? label}
                <Icon name={trail} size={16} className={styles.trail} />
              </button>
            </div>
          </>
        )}
      </>
    );
  }

  return (
    <div role="complementary" aria-label={title} className={styles.pill} style={pos}>
      <span aria-hidden="true" className={styles.glyph}>
        <Icon name={icon} size={20} />
      </span>
      <span className={styles.title}>{title}</span>
      <button type="button" ref={actionRef} className={styles.action} onClick={fire}>
        {label}
        <Icon name={trail} size={16} className={styles.trail} />
      </button>
      <IconButton
        icon="close"
        glyph={18}
        className={styles.dismiss}
        aria-label="Dismiss"
        onClick={() => setDismissed(true)}
      />
    </div>
  );
}
