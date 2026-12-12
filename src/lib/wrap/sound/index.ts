import {
  duck,
  firstTap,
  isOn,
  loadPack,
  play,
  release,
  setEnabled,
  setIntensity,
  setMusic,
  setStyle,
  subscribe,
  toggle,
  unlock,
} from './engine';

export type { CueName, CueOpts, MusicIntensity, MusicStyle } from './cueNames';
export { CUE_NAMES } from './cueNames';
export type { SoundPackManifest, SoundSource } from './pack';
export { AIRMAIL_PACK } from './packs/airmail';
export * from './cueTimeline';
export { useWrapSound, type WrapSound } from './useWrapSound';

/** The letter's sound layer, in the prototype's shape (SND in LetterV2.dc.html). */
export const wrapSound = {
  unlock,
  firstTap,
  setEnabled,
  isOn,
  toggle,
  music: setMusic,
  style: setStyle,
  intensity: setIntensity,
  duck,
  play,
  loadPack,
  release,
  subscribe,
} as const;
