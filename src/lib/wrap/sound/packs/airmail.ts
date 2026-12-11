import type { SoundPackManifest } from '../pack';

/**
 * The Airmail letter's sound pack. Empty until design supplies the files, so
 * every cue and the music play from the synth. To add a sound, drop its files
 * in public/wrap/sound/airmail/ and list them here (see ../README.md), e.g.
 *
 *   music: { src: ['/wrap/sound/airmail/music.webm', '/wrap/sound/airmail/music.m4a'] },
 *   cues: { sealCrack: { src: ['/wrap/sound/airmail/sealCrack.webm', '/wrap/sound/airmail/sealCrack.m4a'], gain: 0.9 } },
 */
export const AIRMAIL_PACK: SoundPackManifest = {
  id: 'airmail',
  cues: {},
};
