import type { MouseEvent, ReactNode } from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import Link from 'next/link';
import { cx } from '@/lib/utils/cx';
import { Icon } from '@/components/atoms/Icon/Icon';
import { OfflineBanner } from '@/components/molecules/OfflineBanner/OfflineBanner';
import styles from './FocusPage.module.css';

type FocusPageProps = {
  /** Where the header's link goes, and what it says ("Go to Bookings"). */
  back: { href: string; label: string };
  /** Where the logo goes: the viewer's Home. Falls back to `back` while unknown. */
  home?: string;
  offline?: boolean;
  /** 1080px instead of 720px: the lobby with its aside beside it (`lobbySplit`). */
  wide?: boolean;
  /**
   * `call`: the call page (Session Join.dc.html `callDesk`, `callMob`): the
   * full window, the header carries the session (`bar`, `actions`) and its
   * logo is not a link, so nothing leaves the call unasked; on phones the
   * header goes and the page is dark, the call full screen.
   */
  variant?: 'page' | 'call';
  /** Between the logo and the back link: the call's pill, title and time. */
  bar?: ReactNode;
  /** After the back link: the call's Session info toggle. */
  actions?: ReactNode;
  /** The back link was pressed; `preventDefault()` to ask first (Leave the call?). */
  onBack?: (e: MouseEvent<HTMLAnchorElement>) => void;
  children: ReactNode;
};

/**
 * Session Join.dc.html's frame: a slim header (logo and one way back) over a
 * grey page, and **no nav rail**. For a page someone opens to do one thing
 * right now, so nothing else competes with it. A deliberate exception to
 * "every app screen renders inside AppShell" (design-divergence.md).
 */
export function FocusPage({
  back,
  home,
  offline,
  wide,
  variant = 'page',
  bar,
  actions,
  onBack,
  children,
}: FocusPageProps) {
  const call = variant === 'call';
  return (
    <div className={cx(styles.page, call && styles.call)}>
      <header className={styles.header}>
        {call ? (
          <span className={styles.logo}>
            <BrandLogo width={180} height={24} priority />
          </span>
        ) : (
          <Link
            href={home ?? back.href}
            prefetch={false}
            className={styles.logo}
            aria-label={home ? 'EduFurther: Home' : `EduFurther: ${back.label}`}
          >
            <BrandLogo width={180} height={24} priority />
          </Link>
        )}
        {call && <span aria-hidden className={styles.divider} />}
        {bar && <div className={styles.bar}>{bar}</div>}
        <Link href={back.href} prefetch={false} className={styles.back} onClick={onBack}>
          {back.label}
          {!call && <Icon name="arrow_forward" size={16} />}
        </Link>
        {actions}
      </header>
      {offline && <OfflineBanner />}
      <main className={cx(styles.main, wide && styles.wide)}>{children}</main>
    </div>
  );
}
