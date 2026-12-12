import type { IconName } from '@/components/atoms/Icon/iconNames';
import type { WrapLetter } from '@/lib/api/data/wraps';
import type { Ground, SceneRegistry } from '../../../_engine/types';

export type ContentsTile = { key: string; label: string; icon: IconName; ground: Ground };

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
    return scene?.tile ? [{ key, ...scene.tile, ground: scene.ground(0) }] : [];
  });
  return { year: l.edition.year, tiles: tiles.slice(0, MAX_TILES) };
}
