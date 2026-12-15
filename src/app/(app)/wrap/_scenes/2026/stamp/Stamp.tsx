import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { StampDrop } from '../frame';
import { BADGE_ART, badgeKey } from './badgeArt';
import styles from './Stamp.module.css';

export type StampFace = 'blue' | 'gold' | 'mint';

type StampProps = {
  name: string;
  sub: string;
  face: StampFace;
  /**
   * The name as drawn: a heading at 22, 24 or 26; or `kicker`, small capitals
   * at the top over a big `figure` (stamp 1, "Founding mentor" over its 1).
   */
  nameSize: 22 | 24 | 26 | 'kicker';
  /** Stamp 1's figure under a kicker name: its slot, drawn large. */
  figure?: string;
  /** Its resting tilt, deg (the design: -3 or 3). */
  tilt: number;
  /** Where the drop is (frame.ts stampDrop). */
  drop: StampDrop;
  /** `small`: 80% (160×192), as consistency and momentum; `card`: 70% (140×168), the carousel's. */
  size?: 'small' | 'card';
  /** The face's picture: a 180×220 SVG, decorative. The generic art when `icon` is null. */
  art: ReactNode;
  /**
   * v2: the badge's own glyph (the server names it), drawn in the art's
   * place. Null or absent (a v1 letter, or a name the icon font lacks): `art`.
   */
  icon?: IconName | null;
  /**
   * v2: the server's stamp key. A badge the designer draws (badgeArt) takes
   * the whole face: its own colour, drawing and small name at the top, over
   * `face`, `art`, `icon`, `figure` and the drawn line. Unknown or null: as before.
   */
  badge?: string | null;
  className?: string;
};

/**
 * One of the letter's three stamps (LetterV2/V3.dc.html), dropped onto the
 * page. Its name and line are text, so they are read out; the art is not.
 */
export function Stamp({
  name,
  sub,
  face,
  nameSize,
  figure,
  tilt,
  drop,
  size,
  art,
  icon,
  badge,
  className,
}: StampProps) {
  const drawn = badgeKey(badge);
  const style: CSSProperties = {
    opacity: drop.opacity,
    transform: `translateY(${drop.y.toFixed(1)}px) rotate(${tilt}deg) rotate(${drop.rotate.toFixed(2)}deg) scale(${drop.scale.toFixed(3)})`,
    filter: `drop-shadow(0 ${drop.shadowY.toFixed(1)}px ${drop.shadowBlur.toFixed(1)}px rgba(9, 22, 35, ${drop.shadowAlpha.toFixed(3)}))`,
  };
  return (
    <div className={cx(styles.holder, size && styles[size], className)} style={style}>
      <div className={styles.shrink}>
        <div className={cx(wrap.pf, styles.paper)}>
          {drawn ? (
            <div className={styles.face} data-badge={drawn}>
              <svg
                width="180"
                height="220"
                viewBox="0 0 180 220"
                className={styles.art}
                aria-hidden
              >
                {BADGE_ART[drawn]}
              </svg>
              <p className={cx(wrap.mono, styles.badgeName)}>{name}</p>
              {/* The board draws no line on the badge; it is still said, after the name. */}
              <span className="sr-only">{sub}</span>
            </div>
          ) : (
            <div className={styles.face} data-face={face}>
              <svg
                width="180"
                height="220"
                viewBox="0 0 180 220"
                className={styles.art}
                aria-hidden
              >
                {icon ? (
                  <rect x="7" y="7" width="166" height="206" rx="2" className={styles.glyphFrame} />
                ) : (
                  art
                )}
              </svg>
              {icon && (
                <span className={styles.glyph}>
                  <Icon name={icon} size={40} />
                </span>
              )}
              <p
                className={cx(nameSize === 'kicker' ? wrap.mono : wrap.head, styles.name)}
                data-size={nameSize}
              >
                {name}
              </p>
              {/* The glyph stands where stamp 1's figure would: one or the other. */}
              {figure && !icon && (
                <div className={cx(wrap.disp, styles.figure)} aria-hidden>
                  {figure}
                </div>
              )}
              <div className={cx(wrap.mono, styles.sub)}>{sub}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
