import type { ReactNode } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { IconTile, type IconTileTone } from '@/components/atoms/IconTile/IconTile';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import { cx } from '@/lib/utils/cx';
import styles from './IconListItem.module.css';

type IconListItemProps = {
  icon: IconName;
  /**
   * blue: education. gold: scholarships and awards (Mentor Profile.dc.html).
   * guide: a feature's selling point, blue-700 (Invite Landing.dc.html).
   */
  tone: Extract<IconTileTone, 'blue' | 'gold' | 'guide'>;
  title: string;
  meta?: string | null;
  /** Under the meta, in the text column: a badge that moves there on phones. */
  under?: ReactNode;
  /** After the text: a badge, the owner's Edit (Mentor Profile.dc.html rows). */
  trailing?: ReactNode;
  /**
   * row: a profile list row (Mentor Profile.dc.html), a square tile, padded.
   * setting: a Settings list row (Mentee Settings.dc.html `eduRows`, Mentor
   * Settings.dc.html `awardRows`): 16/20 padding, a 22px glyph, ink-700 meta.
   * feature: a selling point (Invite Landing.dc.html benefits), a round tile,
   * a 16px title and a 14px line, unpadded: the list sets the gaps.
   */
  variant?: 'row' | 'setting' | 'feature';
  /** li when the item is one of a list's items. */
  as?: 'div' | 'li';
  /** Placement only: the list's divider. */
  className?: string;
};

/** One row of an icon list: a 40px icon tile, a title and a meta line. */
export function IconListItem({
  icon,
  tone,
  title,
  meta,
  under,
  trailing,
  variant = 'row',
  as: El = 'div',
  className,
}: IconListItemProps) {
  return (
    <El className={cx(styles.row, variant !== 'row' && styles[variant], className)}>
      {/* A feature's tile is a disc (Invite Landing.dc.html). */}
      <IconTile shape={variant === 'feature' ? 'full' : undefined} tone={tone}>
        <Icon name={icon} size={variant === 'setting' ? 22 : 20} />
      </IconTile>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {meta && <span className={styles.meta}>{meta}</span>}
        {under}
      </span>
      {trailing}
    </El>
  );
}
