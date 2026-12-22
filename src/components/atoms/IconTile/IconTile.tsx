import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx } from '@/lib/utils/cx';
import styles from './IconTile.module.css';

/**
 * A tile's tone is its role. Each sets the glyph ink and the ground (and, for
 * an app, the ring), so a caller passes one value. Values as drawn:
 * blue: blue-500 on blue-50, gold: yellow-900 on gold-subtle, green: green-700
 * on green-50 (a list's or a stat's category, Mentor Profile.dc.html).
 * guide: blue-700 on blue-50 (a step or benefit in a guided flow).
 * neutral: ink-700 on ink-50 (a setting, a question, an unknown figure).
 * muted: ink-600 on ink-50 (a quiet disc inside a control).
 * mark: ink-900 on ink-50 (a brand mark drawn in currentColor).
 * app-blue, app-green: blue-500 / green-600 on a white ringed tile (an app or
 * provider, Integrations.dc.html). success: green-700 on white (a tile on a
 * success card). project-conventions records which screen uses which.
 */
export type IconTileTone =
  | 'blue'
  | 'gold'
  | 'green'
  | 'guide'
  | 'neutral'
  | 'muted'
  | 'mark'
  | 'app-blue'
  | 'app-green'
  | 'success';

type IconTileProps = Omit<ComponentPropsWithRef<'span'>, 'children'> & {
  /** The glyph: an Icon, a BrandIcon or a mark, sized by the caller. */
  children: ReactNode;
  /** px, each a spacing token (space-6 to space-12). 40 by default. */
  size?: 24 | 32 | 36 | 40 | 48;
  /** Corner: radius-md, radius-lg (the default), or a disc. */
  shape?: 'md' | 'lg' | 'full';
  /** blue by default. */
  tone?: IconTileTone;
  /** Overrides the tone's ground: card (white, e.g. a chosen card's tile) or none (a mark with its own colours). */
  ground?: 'card' | 'none';
  /** An inset hairline (so the box keeps its size): border-subtle, green-100 on success. Apps have it already. */
  ring?: boolean;
};

/**
 * An icon in a tinted square, rounded square or disc: the one tile every row,
 * card and list draws its glyph in. Decorative (`aria-hidden`) unless the
 * caller names it with `role` or `aria-label`. `className` is for placement
 * only (a margin, an alignment); the look comes from the props.
 */
export function IconTile({
  children,
  size,
  shape,
  tone,
  ground,
  ring,
  className,
  ...rest
}: IconTileProps) {
  // The look rides on data attributes, not one class per value, and the
  // defaults live in the CSS: the class map and the default values would ship
  // in every page's JS, and the mentor dashboard sits at its JS budget.
  const named = rest.role !== undefined || rest['aria-label'] !== undefined;
  return (
    <span
      aria-hidden={named ? undefined : true}
      {...rest}
      className={cx(styles.tile, className)}
      data-size={size}
      data-shape={shape}
      data-tone={tone}
      data-ground={ground}
      data-ring={ring || undefined}
    >
      {children}
    </span>
  );
}
