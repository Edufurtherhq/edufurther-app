import { defineScene } from '../../_engine/types';
import type { PlatformDesign } from '../index';
import { MenteesScene } from './mentees/MenteesScene';
import { MENTEES_SECONDS, selectMentees } from './mentees/menteesFrame';
import { MentorsScene } from './mentors/MentorsScene';
import { MENTORS_SECONDS, selectMentors } from './mentors/mentorsFrame';
import { PairsScene } from './pairs/PairsScene';
import { PAIRS_SECONDS, selectPairs } from './pairs/pairsFrame';
import { TitleScene } from './title/TitleScene';
import { TITLE_SECONDS, selectTitle } from './title/titleFrame';

/**
 * The 2026 Platform wrap (PlatformWrap.dc.html), by scene key, in the
 * design's order. The design is one autoplaying timeline: every scene is
 * `timeline`, each with its own wipe; grounds are its SC table. Scenes land
 * in batches (PR 7a: the title; 7b: mentees, mentors, pairs); a key in `order` with no scene yet is
 * skipped, so each batch plays end to end.
 */
export const PLATFORM_2026: PlatformDesign = {
  order: [
    'title',
    'mentees',
    'mentors',
    'pairs',
    'minutes',
    'sessions',
    'topics',
    'journeys',
    'rhythm',
    'wins',
    'voices',
    'shipped',
    'thanks',
    'outro',
  ],
  registry: {
    title: defineScene({
      key: 'title',
      durationMs: TITLE_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 'b',
      ground: () => 'blue',
      select: selectTitle,
      Component: TitleScene,
    }),
    mentees: defineScene({
      key: 'mentees',
      durationMs: MENTEES_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 'b',
      ground: () => 'mint',
      select: selectMentees,
      Component: MenteesScene,
    }),
    mentors: defineScene({
      key: 'mentors',
      durationMs: MENTORS_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 'r',
      ground: () => 'navy',
      select: selectMentors,
      Component: MentorsScene,
    }),
    pairs: defineScene({
      key: 'pairs',
      durationMs: PAIRS_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 'b',
      ground: () => 'blueDeep',
      select: selectPairs,
      Component: PairsScene,
    }),
  },
};
