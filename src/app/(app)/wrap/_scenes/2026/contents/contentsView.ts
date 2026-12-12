import type { IconName } from '@/components/atoms/Icon/iconNames';
import type { WrapLetter } from '@/lib/api/data/wraps';
import type { Ground, SceneRegistry } from '../../../_engine/types';
import type { StampArchetype } from '../../../_parts/stampStyle';

export type ContentsTile = {
  key: string;
  label: string;
  icon: IconName;
  ground: Ground;
  /** The archetype's tile shows this letter's stamp (the 48px strip) in place of the icon. */
  archetype?: StampArchetype;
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
    const arch = key === 'archetype' ? l.content.archetype : null;
    return [{ key, ...scene.tile, ground: scene.ground(0), ...(arch && { archetype: arch }) }];
  });
  return { year: l.edition.year, tiles: tiles.slice(0, MAX_TILES) };
}
