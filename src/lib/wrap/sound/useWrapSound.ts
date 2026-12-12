'use client';

import { useSyncExternalStore } from 'react';
import {
  duck,
  firstTap,
  isOn,
  loadPack,
  play,
  release,
  setIntensity,
  setMusic,
  setStyle,
  subscribe,
  toggle,
} from './engine';

export interface WrapSound {
  /** Sound is on: drives the speaker button's aria-pressed. */
  on: boolean;
  /** The speaker button: flips sound and remembers it for the browser session. */
  toggle: typeof toggle;
  /** "Open my envelope". */
  firstTap: typeof firstTap;
  play: typeof play;
  music: typeof setMusic;
  style: typeof setStyle;
  intensity: typeof setIntensity;
  duck: typeof duck;
  loadPack: typeof loadPack;
  /** Call when the letter closes. */
  release: typeof release;
}

// The engine's functions are module-level, so the object only changes with `on`.
const actions = {
  toggle,
  firstTap,
  play,
  music: setMusic,
  style: setStyle,
  intensity: setIntensity,
  duck,
  loadPack,
  release,
};
const withOn = { true: { ...actions, on: true }, false: { ...actions, on: false } } as const;

/** The letter shell's handle on the sound layer. Server render: sound is off. */
export function useWrapSound(): WrapSound {
  const on = useSyncExternalStore(subscribe, isOn, () => false);
  return withOn[on ? 'true' : 'false'];
}
