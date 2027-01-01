import type { ReactNode, Ref } from 'react';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { cx } from '@/lib/utils/cx';
import styles from './PageHeader.module.css';

type PageHeaderProps = {
  title: string;
  /** On the title's baseline, quieter (Sessions' "· 2 of 5"). */
  titleAside?: ReactNode;
  /** One line of context: text, or a control in its place (Bookings' time zone, a skeleton). */
  subtitle?: ReactNode;
  /** Right of the title on wide screens, under it when it wraps (a search, an action). */
  actions?: ReactNode;
  /** Caps the title block so a long subtitle wraps early (Calendar 460px, others 520px). */
  measure?: 'narrow' | 'wide';
  /** While the page loads: the subtitle is a placeholder. */
  busy?: boolean;
  /** Home's "Welcome back, Ada": a larger, quieter subtitle (Mentor and Mentee Dashboard v2). */
  greeting?: boolean;
  /** Given, the title takes focus by script (where focus goes when its control leaves). */
  titleRef?: Ref<HTMLHeadingElement>;
  ref?: Ref<HTMLElement>;
};

/** Every page's h1 and one line of context, member and admin screens alike. */
export function PageHeader({
  title,
  titleAside,
  subtitle,
  actions,
  measure,
  busy,
  greeting,
  titleRef,
  ref,
}: PageHeaderProps) {
  const heading = (
    <h1 ref={titleRef} tabIndex={titleRef ? -1 : undefined} className={styles.title}>
      {title}
    </h1>
  );
  return (
    <header ref={ref} className={styles.header} aria-busy={busy || undefined}>
      <div className={cx(styles.text, measure && styles[measure])}>
        {titleAside ? (
          <div className={styles.titleRow}>
            {heading}
            {titleAside}
          </div>
        ) : (
          heading
        )}
        {typeof subtitle === 'string' ? (
          <p className={cx(styles.subtitle, greeting && styles.greeting)}>{subtitle}</p>
        ) : (
          subtitle
        )}
      </div>
      {actions}
    </header>
  );
}

/** The greeting while what it says is still loading: no title yet, the same place held. */
export function PageHeaderSkeleton() {
  return (
    <header className={styles.header}>
      <div className={styles.text}>
        <Skeleton width="240px" height="24px" />
        <Skeleton width="180px" height="14px" />
      </div>
    </header>
  );
}
