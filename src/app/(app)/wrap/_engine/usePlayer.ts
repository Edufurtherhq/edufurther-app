'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Player, type PlayerConfig, type PlayerView } from './player';
import type { SceneEntry } from './types';

/**
 * The letter's player for this mount (player.ts): its view for rendering, and
 * the player itself for the controls. The scene list is fixed for the mount;
 * the config follows the props.
 */
export function usePlayer<L>(
  scenes: readonly SceneEntry<L>[],
  { slideSeconds, autoAdvance, reduced, onEnter }: PlayerConfig,
): { view: PlayerView; player: Player<L> } {
  const [player] = useState(
    () => new Player(scenes, { slideSeconds, autoAdvance, reduced, onEnter }),
  );
  useEffect(() => {
    player.configure({ slideSeconds, autoAdvance, reduced, onEnter });
  }, [player, slideSeconds, autoAdvance, reduced, onEnter]);
  useEffect(() => {
    player.start();
    return () => player.stop();
  }, [player]);
  const view = useSyncExternalStore(player.subscribe, player.getView, player.getView);
  return { view, player };
}
