/** Every named sound cue in the letter, from the design's sound spec (LetterV2.dc.html). */
export const CUE_NAMES = [
  'envelopeArrive',
  'sealCrack',
  'flapLift',
  'paperGlide',
  'paperRustle',
  'pageFlip',
  'penScratch',
  'penStrike',
  'keyClack',
  'stampThump',
  'pencilCircle',
  'revealTear',
  'paperFlutter',
  'softTap',
  'typing',
  'whoosh',
  'drumroll',
  'cymbal',
  'confettiPop',
  'paperFold',
  'sealPress',
  'waxPress',
  'twineSlip',
] as const;

export type CueName = (typeof CUE_NAMES)[number];

/** Repeat count and spread for cues that are a burst (typing, keyClack). Files ignore them. */
export interface CueOpts {
  n?: number;
  dur?: number;
}

export type MusicStyle = 'groove' | 'ambient';
export type MusicIntensity = 0 | 1;
