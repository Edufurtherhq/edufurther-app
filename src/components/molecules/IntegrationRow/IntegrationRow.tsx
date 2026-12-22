import type { ReactNode } from 'react';
import { Badge } from '@/components/atoms/Badge/Badge';
import { Icon } from '@/components/atoms/Icon/Icon';
import { IconTile, type IconTileTone } from '@/components/atoms/IconTile/IconTile';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import { cx } from '@/lib/utils/cx';
import styles from './IntegrationRow.module.css';

export type RowStatus = {
  /** `good` is a working connection, `warn` something the mentor must fix. */
  tone: 'good' | 'warn';
  text: string;
};

type IntegrationRowProps = {
  icon: IconName;
  /** app-blue, app-green: an app's glyph on a white ringed tile. neutral: a setting's, on ink-50. */
  tone: Extract<IconTileTone, 'app-blue' | 'app-green' | 'neutral'>;
  label: string;
  /** e.g. "Coming soon". */
  badge?: string;
  /** neutral ("Coming soon") by default; green for a good state ("Verified"). */
  badgeColor?: 'neutral' | 'green';
  /** A line under the label, drawn by the caller: the setting's current value. */
  value?: ReactNode;
  description?: string;
  status?: RowStatus;
  /** Buttons, owned by the caller — the row knows nothing about connecting. */
  actions?: ReactNode;
  /** A notice under the row: why a connection stopped working. */
  footer?: ReactNode;
  /**
   * app: Integrations.dc.html, 16/20 padding (16 on phones), a 22px glyph.
   * setting: SecuritySettings.dc.html, 20 all round, a 20px glyph.
   */
  variant?: 'app' | 'setting';
  /** Placement only: a divider between a card's rows. */
  className?: string;
};

/**
 * One app in an integration list (Integrations.dc.html `g.apps`), or one
 * account setting (SecuritySettings.dc.html): icon tile, name, what it is,
 * and whatever the caller puts in the action slot.
 */
export function IntegrationRow({
  icon,
  tone,
  label,
  badge,
  badgeColor = 'neutral',
  value,
  description,
  status,
  actions,
  footer,
  variant = 'app',
  className,
}: IntegrationRowProps) {
  return (
    <div className={cx(styles.row, variant === 'setting' && styles.setting, className)}>
      <div className={styles.main}>
        {/* An app's glyph on a white ringed tile; a setting's on ink-50. */}
        <IconTile tone={tone}>
          <Icon name={icon} size={variant === 'setting' ? 20 : 22} />
        </IconTile>
        <div className={styles.text}>
          <span className={styles.label}>
            {label}
            {badge && (
              <Badge type="accent" color={badgeColor} size="sm">
                {badge}
              </Badge>
            )}
          </span>
          {value}
          {description && <span className={styles.description}>{description}</span>}
          {status && (
            <span className={cx(styles.status, styles[status.tone])}>
              <Icon name={status.tone === 'good' ? 'check_circle' : 'error'} size={16} />
              {status.text}
            </span>
          )}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  );
}
