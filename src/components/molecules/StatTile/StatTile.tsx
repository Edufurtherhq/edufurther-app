import { Icon } from '@/components/atoms/Icon/Icon';
import { IconTile, type IconTileTone } from '@/components/atoms/IconTile/IconTile';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import { cx } from '@/lib/utils/cx';
import styles from './StatTile.module.css';

type StatTileProps = {
  icon: IconName;
  tone: Extract<IconTileTone, 'gold' | 'blue' | 'green' | 'neutral'>;
  /** Null: nothing is known yet — shown as a muted "No data yet", never as 0. */
  value: string | null;
  label: string;
  className?: string;
};

/** A number with plain wording (Mentor Profile.dc.html: track record). */
export function StatTile({ icon, tone, value, label, className }: StatTileProps) {
  return (
    <div className={cx(styles.stat, className)}>
      <IconTile size={32} shape="md" tone={tone}>
        <Icon name={icon} size={18} />
      </IconTile>
      <span className={styles.text}>
        <span className={cx(styles.value, value === null && styles.empty)}>
          {value ?? 'No data yet'}
        </span>
        <span className={styles.label}>{label}</span>
      </span>
    </div>
  );
}
