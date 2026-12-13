import type { WrapLetter, WrapSceneKey } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { formatLetterDate } from '@/lib/utils/format';
import { defineScene, type SceneRegistry } from '../../_engine/types';
import { GOLD_AT, selectArchetype } from './archetype/archetypeFrame';
import { ArchetypeScene } from './archetype/ArchetypeScene';
import { selectConsistency } from './consistency/consistencyFrame';
import { ConsistencyScene } from './consistency/ConsistencyScene';
import { CONTENTS_REST_T } from './contents/contentsFrame';
import { ContentsScene } from './contents/ContentsScene';
import { selectContents } from './contents/contentsView';
import { EnvelopeScene } from './envelope/EnvelopeScene';
import { GoalsScene } from './goals/GoalsScene';
import { goalsView } from './goals/goalsView';
import { LetterScene } from './letter/LetterScene';
import { MEMBER_SINCE_TURN, selectMemberSince } from './member_since/memberSinceFrame';
import { MemberSinceScene } from './member_since/MemberSinceScene';
import { ASK_MS as MINUTES_ASK_MS, MINUTES_KEY, selectMinutes } from './minutes/minutesFrame';
import { MinutesScene } from './minutes/MinutesScene';
import { letterView } from './letter/letterView';
import { selectMomentum } from './momentum/momentumFrame';
import { MomentumScene } from './momentum/MomentumScene';
import { selectRating, selectReviews } from './rating/ratingFrame';
import { RatingScene } from './rating/RatingScene';
import { selectReach } from './reach/reachFrame';
import { ReachScene } from './reach/ReachScene';
import { RecapScene } from './recap/RecapScene';
import { selectReturning } from './returning/returningFrame';
import { ReturningScene } from './returning/ReturningScene';
import { selectStamps } from './stamps/stampsFrame';
import { StampsScene } from './stamps/StampsScene';
import { recapView } from './recap/recapView';
import { ASK_MS, selectRhythm } from './rhythm/rhythmFrame';
import { RhythmScene } from './rhythm/RhythmScene';
import { selectShare } from './share/shareFrame';
import { ShareScene } from './share/ShareScene';
import { selectTopics } from './topics/topicsFrame';
import { TopicsScene } from './topics/TopicsScene';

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
  // The figures on the pale ground; deep blue once the circle has opened for stamp 1.
  member_since: defineScene({
    key: 'member_since',
    durationMs: 15000,
    initialMode: 'timeline',
    ground: (t) => (t >= MEMBER_SINCE_TURN ? 'blueDeep' : 'blueTint'),
    select: selectMemberSince,
    Component: MemberSinceScene,
  }),
  // The break, then the grid: a tile per scene this letter plays (each scene's `tile`).
  // It ends handing off (its first tile grows full-screen into the next scene),
  // so it is read at the grid at rest.
  contents: defineScene({
    key: 'contents',
    durationMs: 18000,
    initialMode: 'timeline',
    restT: CONTENTS_REST_T,
    ground: () => 'blueDeep',
    // Read when a letter opens, after the registry exists.
    select: (l: WrapLetter) => selectContents(l, REGISTRY_2026),
    Component: ContentsScene,
  }),
  // The minutes quiz: the question types in (4.2 s), a guess restarts it on the answer (11 s).
  minutes: defineScene({
    key: MINUTES_KEY,
    durationMs: MINUTES_ASK_MS,
    initialMode: 'wait',
    minDwellSeconds: 12,
    asks: true,
    ground: () => 'blue',
    tile: { label: C.minutesKicker, icon: 'schedule' },
    select: selectMinutes,
    Component: MinutesScene,
  }),
  // Asks first (scratch card); revealed, it restarts (3.4 s) and dwells.
  share: defineScene({
    key: 'share',
    durationMs: 900,
    initialMode: 'wait',
    minDwellSeconds: 6,
    asks: true,
    ground: () => 'green',
    tile: { label: C.tileShare, icon: 'pie_chart' },
    select: selectShare,
    Component: ShareScene,
  }),
  // The topics quiz: the question types in (4.2 s), a pick restarts it (4.2 s) and dwells.
  topics: defineScene({
    key: 'topics',
    durationMs: 4200,
    initialMode: 'wait',
    minDwellSeconds: 10,
    asks: true,
    ground: () => 'mintTint',
    tile: { label: C.tileTopics, icon: 'lightbulb' },
    select: selectTopics,
    Component: TopicsScene,
  }),
  rating: defineScene({
    key: 'rating',
    durationMs: 12000,
    initialMode: 'dwell',
    minDwellSeconds: 16,
    ground: () => 'blueTint',
    tile: { label: C.tileRating, icon: 'star' },
    select: selectRating,
    Component: RatingScene,
  }),
  // Contract v2, in rating's place: written reviews as rating's notes, no rating.
  // No design yet (check with the designer).
  reviews: defineScene({
    key: 'reviews',
    durationMs: 9000,
    initialMode: 'dwell',
    minDwellSeconds: 14,
    ground: () => 'blueTint',
    tile: { label: C.tileReviews, icon: 'rate_review' },
    select: selectReviews,
    Component: RatingScene,
  }),
  // Contract v2: the stamps collect on the envelope before the archetype. No
  // tile (the contents grid holds nine) and no design yet.
  stamps: defineScene({
    key: 'stamps',
    durationMs: 7000,
    initialMode: 'dwell',
    minDwellSeconds: 8,
    ground: () => 'blue',
    select: selectStamps,
    Component: StampsScene,
  }),
  archetype: defineScene({
    key: 'archetype',
    durationMs: 8000,
    initialMode: 'dwell',
    minDwellSeconds: 13,
    ground: (t) => (t >= GOLD_AT ? 'gold' : 'navy'),
    // The contents tile draws this letter's stamp (selectContents); the icon is its fallback.
    tile: { label: C.tileArchetype, icon: 'workspace_premium' },
    select: selectArchetype,
    Component: ArchetypeScene,
  }),
  reach: defineScene({
    key: 'reach',
    durationMs: 5000,
    initialMode: 'dwell',
    minDwellSeconds: 10,
    ground: () => 'mint',
    tile: { label: C.reachKicker, icon: 'groups' },
    select: (l: WrapLetter) => selectReach(l, playsScene(l, 'returning')),
    Component: ReachScene,
  }),
  // Contract v2, after reach: repeat mentees (sent from three). Reach's page,
  // no tile and no design yet.
  returning: defineScene({
    key: 'returning',
    durationMs: 6000,
    initialMode: 'dwell',
    minDwellSeconds: 8,
    ground: () => 'mint',
    select: selectReturning,
    Component: ReturningScene,
  }),
  consistency: defineScene({
    key: 'consistency',
    durationMs: 16000,
    initialMode: 'timeline',
    ground: () => 'blueTint',
    tile: { label: C.consistencyKicker, icon: 'calendar_month' },
    select: selectConsistency,
    Component: ConsistencyScene,
  }),
  // V3's lighter year: in consistency's place (the backend sends one or the other).
  momentum: defineScene({
    key: 'momentum',
    durationMs: 16000,
    initialMode: 'timeline',
    ground: () => 'blueTint',
    tile: { label: C.momentumKicker, icon: 'trending_up' },
    select: selectMomentum,
    Component: MomentumScene,
  }),
  rhythm: defineScene({
    key: 'rhythm',
    durationMs: ASK_MS,
    initialMode: 'wait',
    asks: true,
    ground: () => 'violet',
    tile: { label: C.rhythmTile, icon: 'event_repeat' },
    select: selectRhythm,
    Component: RhythmScene,
  }),
  // The year at a glance: gold for its first beat, then navy.
  recap: defineScene({
    key: 'recap',
    durationMs: 11000,
    initialMode: 'timeline',
    ground: (t) => (t < 0.12 ? 'gold' : 'navy'),
    select: recapView,
    Component: RecapScene,
  }),
  // Next year's goals: asks, then a 7 s answer once set (GoalsScene).
  goals: defineScene({
    key: 'goals',
    durationMs: 4200,
    initialMode: 'wait',
    asks: true,
    ground: () => 'navy',
    select: goalsView,
    Component: GoalsScene,
  }),
  // The final letter: holds; its bar is full.
  letter: defineScene({
    key: 'letter',
    durationMs: 1700,
    initialMode: 'hold',
    ground: () => 'paper',
    tile: { label: C.letterTile, icon: 'mail' },
    select: letterView,
    Component: LetterScene,
  }),
};

/** The letter plays `key`: this design has the scene and the server listed it. */
export function playsScene(l: WrapLetter, key: WrapSceneKey): boolean {
  return Object.hasOwn(REGISTRY_2026, key) && l.scenes.includes(key);
}

/** The scene the Download / Share bar starts on (the design: from Minutes). */
export const BAR_FROM_2026 = 'minutes';
