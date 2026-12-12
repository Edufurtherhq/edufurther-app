import { isIconName, type IconName } from '@/components/atoms/Icon/iconNames';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import type { Ground } from '../../../_engine/types';

type TileKey = keyof typeof C.tiles;

/**
 * The contents grid's tiles (LetterV2/V3 MINI): each scene that has one, its
 * icon, and the ground it is drawn on, which is that scene's own ground as it
 * opens (registry.test checks the two agree for every scene registered).
 */
export const CONTENTS_TILES: Readonly<Record<TileKey, { icon: IconName; ground: Ground }>> = {
  minutes: { icon: 'schedule', ground: 'blue' },
  reach: { icon: 'groups', ground: 'mint' },
  consistency: { icon: 'calendar_month', ground: 'blueTint' },
  momentum: { icon: 'trending_up', ground: 'blueTint' },
  rhythm: { icon: 'event_repeat', ground: 'violet' },
  share: { icon: 'pie_chart', ground: 'green' },
  topics: { icon: 'lightbulb', ground: 'mintTint' },
  rating: { icon: 'star', ground: 'blueTint' },
  archetype: { icon: 'anchor', ground: 'navy' },
  letter: { icon: 'mail', ground: 'paper' },
};

const isTileKey = (k: string): k is TileKey => k in CONTENTS_TILES;

export type ContentsTile = { key: string; label: string; icon: IconName; ground: Ground };

export type ContentsView = { year: number; tiles: ContentsTile[] };

/** The scenes this letter has, in its order, that the grid shows (at most nine). */
export function selectContents(l: WrapLetter): ContentsView {
  const archetypeIcon = l.content.archetype.icon;
  const tiles = l.scenes.filter(isTileKey).map((key) => ({
    key,
    label: C.tiles[key],
    // The archetype tile wears the archetype's own icon (V2 anchor, V3 history_edu).
    icon:
      key === 'archetype' && isIconName(archetypeIcon) ? archetypeIcon : CONTENTS_TILES[key].icon,
    ground: CONTENTS_TILES[key].ground,
  }));
  return { year: l.edition.year, tiles: tiles.slice(0, 9) };
}
