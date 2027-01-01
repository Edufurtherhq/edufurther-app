import type { ReactNode } from 'react';
import { cx } from '@/lib/utils/cx';
import { Icon } from '@/components/atoms/Icon/Icon';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import { IconButton } from '@/components/atoms/IconButton/IconButton';
import styles from './Notice.module.css';

type NoticeProps = {
  /**
   * neutral, info: the app's notices (a leading `icon`, no ring).
   * brand: the DS Notice's `info` tone (a 2px ring, the trailing `info` icon),
   * in the blue ramp since the DS's brand ramp is banned in product UI. It replaces the DS `warning` (amber) tone,
   * retired 2026-11-12 (owner): an outage or a not-set-up state.
   * success: done, in green (a review that is live), drawn as neutral and info.
   * danger: the same DS callout in red (Mentor Onboarding `submitErr`).
   * The DS tones always show their own trailing icon, so `icon` is ignored.
   */
  tone: 'neutral' | 'info' | 'success' | 'brand' | 'danger';
  /** Omit for a plain tip (Session Types' "Every extra question lowers bookings"). */
  icon?: IconName;
  /** Bold lead-in, e.g. "You're offline." */
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  /** So a control the notice is about can point at it with aria-describedby. */
  id?: string;
  /**
   * False when the page says it through its own always-present LiveRegion: a
   * region inserted with its text already in it is often skipped, and two
   * regions saying one thing read it twice.
   */
  live?: boolean;
  /** DS `show-icon`: false drops the brand / danger tones' trailing icon (SecuritySettings delete warning). */
  showIcon?: boolean;
  /** The title on a line of its own, for one that isn't a lead-in sentence. */
  stacked?: boolean;
  /** A button, when there's something to do: after the text, or under it when there's no room. */
  action?: ReactNode;
  /** A line of its own under the rest, e.g. how the action is going. */
  footer?: ReactNode;
};

/** Inline status notice inside a page region. Announced politely; a danger one interrupts. */
export function Notice({
  tone,
  icon,
  title,
  children,
  onDismiss,
  id,
  live = true,
  showIcon = true,
  stacked,
  action,
  footer,
}: NoticeProps) {
  const ds = tone === 'brand' || tone === 'danger';
  return (
    <div
      id={id}
      role={live ? (tone === 'danger' ? 'alert' : 'status') : undefined}
      className={cx(
        styles.notice,
        ds && styles.ds,
        styles[tone],
        stacked && styles.stacked,
        !!(action || footer) && styles.wraps,
      )}
    >
      {icon && !ds && <Icon name={icon} size={20} className={styles.icon} />}
      <p className={styles.text}>
        {title && <strong>{title}</strong>} {children}
      </p>
      {ds && showIcon && (
        <Icon name={tone === 'brand' ? 'info' : 'error'} size={24} className={styles.icon} />
      )}
      {action}
      {onDismiss && <IconButton icon="close" size="sm" aria-label="Dismiss" onClick={onDismiss} />}
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  );
}
