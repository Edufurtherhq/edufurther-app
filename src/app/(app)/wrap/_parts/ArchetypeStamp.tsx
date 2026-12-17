import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { ARCHETYPE_ART, ARCHETYPE_FRAME } from './archetypeArt';
import { stampKey, type StampArchetype } from './stampStyle';
import styles from './ArchetypeStamp.module.css';

export type ArchetypeStampProps = {
  /** null: no archetype this year, and no stamp. */
  archetype: StampArchetype | null;
  /** Drawn where the name is already said (a heading, the scene's sentence): hidden from assistive tech. */
  decorative?: boolean;
  className?: string;
};

/**
 * The archetype's badge, as the designer drew it (Archetypes.dc.html, "Mentor
 * archetypes and badges · 2026"): a 260×312 white perforated stamp with a
 * blue face, a double border and the archetype's own drawing. Nothing is
 * printed on it; the name and line are set under it by the page. Upright: the
 * letter scene and the carousel page place, tilt and move it. The drawing is
 * picked by key, else by the glyph the archetype is sent with, else the
 * Anchor's (stampStyle).
 */
export function ArchetypeStamp({ archetype, decorative = false, className }: ArchetypeStampProps) {
  if (!archetype) return null;
  const key = stampKey(archetype);
  const named = !decorative && Boolean(archetype.name);
  return (
    <div
      className={cx(wrap.pf, styles.stamp, className)}
      data-archetype={key}
      {...(named ? { role: 'img', 'aria-label': archetype.name } : { 'aria-hidden': true })}
    >
      <div className={styles.face}>
        <svg
          width="238"
          height="290"
          viewBox="0 0 200 240"
          preserveAspectRatio="none"
          className={styles.art}
          aria-hidden
        >
          {ARCHETYPE_FRAME}
          {ARCHETYPE_ART[key]}
        </svg>
      </div>
    </div>
  );
}

export type ArchetypeMarkProps = {
  archetype: StampArchetype;
  /** The drawing's height in px; its width follows (4:5). */
  size: number;
  className?: string;
};

/**
 * The archetype's own drawing alone, in one ink (the text's colour), for a
 * tile's corner where the design puts a glyph: the summary and contents
 * grids show the same drawing the stamp does (owner, 17 Dec), not a symbol.
 * The stamp's blue details cut through to the tile's ground
 * (--archetype-cutout). Always decorative: the tile names the archetype.
 */
export function ArchetypeMark({ archetype, size, className }: ArchetypeMarkProps) {
  const key = stampKey(archetype);
  return (
    <svg
      width={(size * 4) / 5}
      height={size}
      viewBox="20 20 160 200"
      className={cx(styles.ink, className)}
      data-archetype={key}
      aria-hidden
    >
      {ARCHETYPE_ART[key]}
    </svg>
  );
}
