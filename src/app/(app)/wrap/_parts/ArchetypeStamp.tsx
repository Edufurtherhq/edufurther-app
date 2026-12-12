import { Icon } from '@/components/atoms/Icon/Icon';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { stampGlyph, stampKey, stampWord, type StampArchetype } from './stampStyle';
import styles from './ArchetypeStamp.module.css';

export type ArchetypeStampProps = {
  /** null: no archetype this year, and no stamp. */
  archetype: StampArchetype | null;
  year: number;
  /** lg: the 150×184 stamp (the scene scales it); sm: the 48px strip, face and glyph only. */
  size: 'lg' | 'sm';
  /** Drawn where the name is already said (a heading, a tile's text): hidden from assistive tech. */
  decorative?: boolean;
  /** The glyph when the server's isn't in the icon font. */
  fallbackIcon?: IconName;
  className?: string;
};

/**
 * The archetype's badge (Main.dc.html option A, the airmail stamp, owner
 * 2026-12-12 pending the designer): a white paper stamp with a dotted edge, a
 * face in the archetype's colour, its glyph, and at lg "EDUFURTHER 2026" over
 * the glyph and the archetype's word under it, tilted its own way. The one
 * drawing for the scene, the recap, the contents tile and Home's banner, so
 * another style (wax seal, postmark) is a change here only. The caller places
 * and moves it; the glyph is the server's (`content.archetype.icon`).
 */
export function ArchetypeStamp({
  archetype,
  year,
  size,
  decorative = false,
  fallbackIcon = 'workspace_premium',
  className,
}: ArchetypeStampProps) {
  if (!archetype) return null;
  const named = !decorative && Boolean(archetype.name);
  return (
    <div
      className={cx(styles.stamp, styles[size], className)}
      data-archetype={stampKey(archetype)}
      {...(named ? { role: 'img', 'aria-label': archetype.name } : { 'aria-hidden': true })}
    >
      <div className={styles.face}>
        {size === 'lg' && <span className={cx(wrap.mono, styles.line)}>{C.stampLine(year)}</span>}
        <span className={styles.glyph}>
          <Icon name={stampGlyph(archetype.icon, fallbackIcon)} size={size === 'lg' ? 40 : 24} />
        </span>
        {size === 'lg' && (
          <span className={cx(wrap.ital, styles.word)}>{stampWord(archetype)}</span>
        )}
      </div>
    </div>
  );
}
