import type { ReactNode } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import styles from './FieldError.module.css';

/**
 * A red line under a field or a form (Sign In.dc.html): icon, then the words. A
 * form's save error is this line too, above or beside its buttons. Announced
 * (`role="alert"`) unless `live` is false (the name Notice uses): the line whose words a live
 * region on the page already says, so they are read once, not twice.
 */
export function FieldError({
  id,
  icon = 'error',
  live = true,
  children,
}: {
  id?: string;
  icon?: IconName;
  /** As Notice's `live`: false when a live region on the page already says the words. */
  live?: boolean;
  children: ReactNode;
}) {
  return (
    <p id={id} role={live ? 'alert' : undefined} className={styles.error}>
      <Icon name={icon} size={16} />
      <span>{children}</span>
    </p>
  );
}
