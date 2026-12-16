import type { CueName, CueOpts, MusicIntensity } from './cueNames';

/**
 * When each scene plays which cue, transcribed from the design's cue table
 * (LetterV2.dc.html, cues(a, b); momentum from LetterV3's). A cue fires when
 * the scene's progress t crosses its threshold. Keys are the PRD 32 scene_key
 * names. The designer's sound update (shimmer, fanfare, cheer) plays for every
 * tier (owner, 15 Dec), though only LetterV2 draws it.
 */
export const SCENE_KEYS = [
  'envelope',
  'member_since',
  'contents',
  'minutes',
  'reach',
  'returning',
  'consistency',
  'momentum',
  'rhythm',
  'share',
  'topics',
  'rating',
  'reviews',
  'stamps',
  'archetype',
  'recap',
  'goals',
  'letter',
] as const;

export type SceneKey = (typeof SCENE_KEYS)[number];

/**
 * Where the scene stands. `done` is the scene's one action: the envelope
 * opened, the guess made (minutes, rhythm, topics), the card revealed (share),
 * the goals set, the letter sealed. `wrong` is a wrong guess (rhythm, topics).
 */
export interface SceneCueState {
  done?: boolean;
  wrong?: boolean;
}

export type SoundAction =
  { kind: 'cue'; cue: CueName; opts?: CueOpts } | { kind: 'music'; on: true };

interface TimedCue {
  at: number;
  /** Absent: the music turns on at this point instead. */
  cue?: CueName;
  opts?: CueOpts;
  /** Plays only before / only after the scene's action. Absent: either. */
  phase?: 'before' | 'after';
  wrongOnly?: true;
}

export const CUE_TIMELINE: Record<SceneKey, readonly TimedCue[]> = {
  envelope: [
    { at: 0.04, cue: 'envelopeArrive', phase: 'before' },
    { at: 0.1, cue: 'sealCrack', phase: 'after' },
    { at: 0.16, cue: 'flapLift', phase: 'after' },
    { at: 0.29, cue: 'paperGlide', phase: 'after' },
    { at: 0.33, cue: 'paperRustle', phase: 'after' },
    { at: 0.46, phase: 'after' },
    { at: 0.6, cue: 'penStrike', phase: 'after' },
    { at: 0.64, cue: 'typing', opts: { n: 12, dur: 0.5 }, phase: 'after' },
  ],
  member_since: [
    { at: 0.13, cue: 'softTap' },
    { at: 0.2, cue: 'softTap' },
    { at: 0.27, cue: 'softTap' },
    { at: 0.47, cue: 'whoosh' },
    { at: 0.585, cue: 'keyClack', opts: { n: 2 } },
    { at: 0.671, cue: 'stampThump' },
    { at: 0.68, cue: 'trophyShimmer' },
    { at: 0.73, cue: 'penScratch' },
  ],
  // Thresholds are on the warped clock: see warpContentsTime.
  contents: [
    ...Array.from({ length: 6 }, (_, i): TimedCue => ({
      at: Math.round((0.03 + i * 0.03) * 1000) / 1000,
      cue: 'softTap',
    })),
    // Every confetti burst pops as it starts (owner, 15 Dec): here at contentsFrame's tau 0, warped.
    { at: 0.188, cue: 'confettiPop' },
    { at: 0.5, cue: 'paperFlutter' },
    { at: 0.86, cue: 'paperGlide' },
  ],
  minutes: [
    { at: 0.13, cue: 'penScratch', phase: 'after' },
    { at: 0.19, cue: 'paperGlide', phase: 'after' },
  ],
  reach: [
    { at: 0.45, cue: 'paperFlutter' },
    { at: 0.72, cue: 'softTap' },
  ],
  // v2, no design yet: reach's own two beats (figures land, the gold glow).
  returning: [
    { at: 0.3, cue: 'paperFlutter' },
    { at: 0.6, cue: 'softTap' },
  ],
  consistency: [
    { at: 0.3, cue: 'penStrike' },
    { at: 0.5, cue: 'paperGlide' },
    { at: 0.68, cue: 'keyClack', opts: { n: 2 } },
    { at: 0.788, cue: 'stampThump' },
    { at: 0.796, cue: 'trophyShimmer' },
    { at: 0.84, cue: 'penScratch' },
  ],
  // LetterV3 slide 6, plus the shimmer on its stamp like every stamp above.
  momentum: [
    { at: 0.42, cue: 'pencilCircle' },
    { at: 0.5, cue: 'paperGlide' },
    { at: 0.68, cue: 'keyClack', opts: { n: 2 } },
    { at: 0.788, cue: 'stampThump' },
    { at: 0.796, cue: 'trophyShimmer' },
    { at: 0.84, cue: 'penScratch' },
  ],
  rhythm: [
    { at: 0.01, cue: 'penStrike', phase: 'after', wrongOnly: true },
    { at: 0.12, cue: 'pencilCircle', phase: 'after' },
    { at: 0.46, cue: 'typing', opts: { n: 10, dur: 0.45 }, phase: 'after' },
    { at: 0.54, cue: 'keyClack', opts: { n: 2 }, phase: 'after' },
    { at: 0.63, cue: 'stampThump', phase: 'after' },
    { at: 0.638, cue: 'trophyShimmer', phase: 'after' },
    { at: 0.74, cue: 'penScratch', phase: 'after' },
  ],
  share: [{ at: 0.42, cue: 'paperFlutter', phase: 'after' }],
  topics: [{ at: 0.02, cue: 'penStrike', phase: 'after', wrongOnly: true }],
  // Event-driven, not timed: EVENT_CUES.quoteCard as each quote card lands.
  rating: [],
  // v2: rating's notes, without the rating (EVENT_CUES.quoteCard as each lands).
  reviews: [],
  // v2, no design yet: a thump as each stamp lands on the envelope (StampsScene's drops).
  stamps: [
    { at: 0.3, cue: 'stampThump' },
    { at: 0.44, cue: 'stampThump' },
    { at: 0.58, cue: 'stampThump' },
  ],
  archetype: [
    { at: 0.23, cue: 'drumroll' },
    { at: 0.465, cue: 'fanfareHit' },
    { at: 0.5, cue: 'stampThump' },
  ],
  recap: [
    { at: 0.04, cue: 'whoosh' },
    // recapFrame's two bursts.
    { at: 0.36, cue: 'confettiPop' },
    { at: 0.37, cue: 'crowdCheer' },
    { at: 0.52, cue: 'paperGlide' },
    { at: 0.66, cue: 'confettiPop' },
  ],
  goals: [
    { at: 0.04, cue: 'typing', opts: { n: 8, dur: 0.4 }, phase: 'before' },
    { at: 0.4, cue: 'paperGlide', phase: 'before' },
    { at: 0.107, cue: 'stampThump', phase: 'after' },
    // goalsFrame's burst once goals are set.
    { at: 0.16, cue: 'confettiPop', phase: 'after' },
    { at: 0.3, cue: 'penScratch', phase: 'after' },
  ],
  letter: [{ at: 0.02, cue: 'paperFold', phase: 'after' }],
};

/** Cues played by an action rather than the clock. */
export const EVENT_CUES = {
  /** Any button or tap in the letter. */
  tap: 'softTap',
  /** The share scratch card reveals. */
  reveal: 'revealTear',
  /** Each rating quote card lands. */
  quoteCard: 'paperFlutter',
} as const satisfies Record<string, CueName>;

/**
 * The contents scene's clock runs slower for its first three quarters, then
 * jumps (design: x <= 0.75 ? x*15/18 : (x*15+3)/18). Its cue thresholds are on
 * this warped clock; the scene's animation uses the same warp.
 */
export function warpContentsTime(x: number): number {
  return x <= 0.75 ? (x * 15) / 18 : (x * 15 + 3) / 18;
}

/**
 * The sound actions to fire as the scene's progress moves from prevT to nextT
 * (0–1). A cue fires once, when prevT < at <= nextT; moving back fires nothing.
 */
export function cuesForCrossing(
  scene: SceneKey,
  prevT: number,
  nextT: number,
  state: SceneCueState = {},
): SoundAction[] {
  const warp = scene === 'contents' ? warpContentsTime : (x: number) => x;
  const a = warp(prevT);
  const b = warp(nextT);
  if (b <= a) return [];
  const phase = state.done ? 'after' : 'before';
  const out: SoundAction[] = [];
  for (const c of CUE_TIMELINE[scene]) {
    if (!(a < c.at && c.at <= b)) continue;
    if (c.phase && c.phase !== phase) continue;
    if (c.wrongOnly && !state.wrong) continue;
    out.push(
      c.cue
        ? { kind: 'cue', cue: c.cue, ...(c.opts && { opts: c.opts }) }
        : { kind: 'music', on: true },
    );
  }
  return out;
}

/** The opening scenes turn without a page sound; from the minutes quiz on, every page change flips. */
const NO_PAGE_FLIP = new Set<SceneKey>(['envelope', 'member_since', 'contents']);

/** Sounds to play when the letter turns to this scene. */
export function cuesOnEnter(scene: SceneKey): SoundAction[] {
  return NO_PAGE_FLIP.has(scene) ? [] : [{ kind: 'cue', cue: 'pageFlip' }];
}

/**
 * Sounds to play when the speaker turns on mid-scene: the envelope still
 * closed replays its arrival (design toggleSound), so it is never silent.
 */
export function cuesOnSoundOn(scene: SceneKey, state: SceneCueState = {}): SoundAction[] {
  return scene === 'envelope' && !state.done ? [{ kind: 'cue', cue: 'envelopeArrive' }] : [];
}

const SPARSE = new Set<SceneKey>(['rating', 'reviews', 'goals', 'letter']);

/**
 * The music on entering a scene. Off on the envelope (its timeline turns it on
 * once opened) and on the final letter; sparse on the quiet scenes.
 */
export function sceneMusic(scene: SceneKey): { on: boolean; intensity: MusicIntensity } {
  return {
    on: scene !== 'envelope' && scene !== 'letter',
    intensity: SPARSE.has(scene) ? 0 : 1,
  };
}
