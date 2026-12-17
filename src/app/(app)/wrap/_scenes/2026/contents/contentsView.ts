import type { IconName } from '@/components/atoms/Icon/iconNames';
import type { WrapLetter } from '@/lib/api/data/wraps';
import type { Ground, SceneRegistry } from '../../../_engine/types';
import { stampGlyph, type StampArchetype } from '../../../_parts/stampStyle';

export type ContentsTile = {
  key: string;
  label: string;
  icon: IconName;
  ground: Ground;
  /** The archetype's tile draws its own drawing, in the tile's ink (owner, 17 Dec). */
  mark?: StampArchetype;
};

export type ContentsView = { year: number; tiles: ContentsTile[] };

/** The grid holds nine (three rows of three, LetterV2). */
export const MAX_TILES = 9;

/**
 * The contents grid (LetterV2/V3 MINI): one tile per scene this letter plays
 * that has one, in the letter's order. Each tile is the scene's own `tile`,
 * drawn on the scene's ground as it opens, so the grid never says something
 * the scene doesn't.
 */
export function selectContents(l: WrapLetter, registry: SceneRegistry<WrapLetter>): ContentsView {
  const tiles = l.scenes.flatMap((key): ContentsTile[] => {
    const scene = registry[key];
    if (!scene?.tile) return [];
    // The archetype's tile draws this letter's glyph, as the design draws the Anchor's.
    const arch = key === 'archetype' ? l.content.archetype : null;
    const icon = arch ? stampGlyph(arch.icon, scene.tile.icon) : scene.tile.icon;
    return [{ key, ...scene.tile, icon, ground: scene.ground(0), ...(arch ? { mark: arch } : {}) }];
  });
  return { year: l.edition.year, tiles: tiles.slice(0, MAX_TILES) };
}
