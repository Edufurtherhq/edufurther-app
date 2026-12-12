import type { WrapLetter } from '@/lib/api/data/wraps';
import { formatLetterDate } from '@/lib/utils/format';
import { defineScene, type SceneRegistry } from '../../_engine/types';
import { ConsistencyScene } from './consistency/ConsistencyScene';
import { selectConsistency } from './consistency/consistencyFrame';
import { EnvelopeScene } from './envelope/EnvelopeScene';
import { MomentumScene } from './momentum/MomentumScene';
import { selectMomentum } from './momentum/momentumFrame';
import { ReachScene } from './reach/ReachScene';
import { selectReach } from './reach/reachFrame';
import { RhythmScene } from './rhythm/RhythmScene';
import { ASK_MS, selectRhythm } from './rhythm/rhythmFrame';

/**
 * The 2026 design's scenes (Mentor Wrap 2026 · Airmail, LetterV2/V3.dc.html),
 * by PRD scene_key. V2 and V3 are one letter: V3 only swaps and drops scenes,
 * which the backend's `scenes` list already says, so both use this registry.
 * Timings are the design's DUR/SEC; grounds its BG.
 *
 * A key the backend sends that isn't here yet is skipped (resolveScenes), so
 * scenes land one by one (PR 5) without a blank page in between.
 */
export const REGISTRY_2026: SceneRegistry<WrapLetter> = {
  envelope: defineScene({
    key: 'envelope',
    durationMs: 1100,
    initialMode: 'wait',
    ground: () => 'blue',
    select: (l: WrapLetter) => ({
      firstName: l.mentor.firstName,
      year: l.edition.year,
      dated: formatLetterDate(l.edition.letterDate),
    }),
    Component: EnvelopeScene,
  }),
  reach: defineScene({
    key: 'reach',
    durationMs: 5000,
    initialMode: 'dwell',
    minDwellSeconds: 10,
    ground: () => 'mint',
    select: selectReach,
    Component: ReachScene,
  }),
  consistency: defineScene({
    key: 'consistency',
    durationMs: 16000,
    initialMode: 'timeline',
    ground: () => 'blueTint',
    select: selectConsistency,
    Component: ConsistencyScene,
  }),
  // V3's lighter year: in consistency's place (the backend sends one or the other).
  momentum: defineScene({
    key: 'momentum',
    durationMs: 16000,
    initialMode: 'timeline',
    ground: () => 'blueTint',
    select: selectMomentum,
    Component: MomentumScene,
  }),
  rhythm: defineScene({
    key: 'rhythm',
    durationMs: ASK_MS,
    initialMode: 'wait',
    asks: true,
    ground: () => 'violet',
    select: selectRhythm,
    Component: RhythmScene,
  }),
};

/** The scene the Download / Share bar starts on (the design: from Minutes). */
export const BAR_FROM_2026 = 'minutes';
