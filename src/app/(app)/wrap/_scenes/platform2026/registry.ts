import { defineScene } from '../../_engine/types';
import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import type { PlatformDesign } from '../index';
import { JourneysScene } from './journeys/JourneysScene';
import { JOURNEYS_SECONDS, selectJourneys } from './journeys/journeysFrame';
import { MenteesScene } from './mentees/MenteesScene';
import { MENTEES_SECONDS, selectMentees } from './mentees/menteesFrame';
import { MentorsScene } from './mentors/MentorsScene';
import { MinutesScene } from './minutes/MinutesScene';
import { MINUTES_SECONDS, selectMinutes } from './minutes/minutesFrame';
import { MENTORS_SECONDS, selectMentors } from './mentors/mentorsFrame';
import { PairsScene } from './pairs/PairsScene';
import { PAIRS_SECONDS, selectPairs } from './pairs/pairsFrame';
import { OutroScene } from './outro/OutroScene';
import { OUTRO_SECONDS, selectOutro } from './outro/outroFrame';
import { RhythmScene } from './rhythm/RhythmScene';
import { RHYTHM_SECONDS, hasRhythm, selectRhythm } from './rhythm/rhythmFrame';
import { SessionsScene } from './sessions/SessionsScene';
import { ShippedScene } from './shipped/ShippedScene';
import { SHIPPED_SECONDS, hasShipped, selectShipped } from './shipped/shippedFrame';
import { REDUCED_DWELL_SECONDS, SESSIONS_SECONDS, selectSessions } from './sessions/sessionsFrame';
import { ThanksScene } from './thanks/ThanksScene';
import {
  THANKS_DWELL_SECONDS,
  THANKS_SECONDS,
  hasThanks,
  selectThanks,
} from './thanks/thanksFrame';
import { TitleScene } from './title/TitleScene';
import { TITLE_SECONDS, selectTitle } from './title/titleFrame';
import { TopicsScene } from './topics/TopicsScene';
import { TOPICS_SECONDS, selectPlatformTopics } from './topics/topicsFrame';
import { WinsScene } from './wins/WinsScene';
import { VoicesScene } from './voices/VoicesScene';
import {
  VOICES_DWELL_SECONDS,
  VOICES_SECONDS,
  hasVoices,
  selectVoices,
} from './voices/voicesFrame';
import { WINS_SECONDS, hasWins, selectWins } from './wins/winsFrame';

/** The scenes that draw only when the year has something for them. */
const SHOWS: Record<string, (w: PlatformWrap) => boolean> = {
  topics: (w) => w.figures.topics.length > 0,
  journeys: (w) => w.figures.origins.length + w.figures.destinations.length > 0,
  rhythm: hasRhythm,
  wins: hasWins,
  voices: hasVoices,
  shipped: hasShipped,
  thanks: hasThanks,
};

/**
 * The 2026 Platform wrap (PlatformWrap.dc.html), by scene key, in the
 * design's order. The design is one autoplaying timeline: every scene is
 * `timeline`, each with its own wipe; grounds are its SC table. Scenes land
 * in batches (PR 7a: the title; 7b: mentees, mentors, pairs; 7c: minutes, sessions,
 * topics; 7d: journeys, rhythm, wins; 7e: voices, shipped, thanks, outro).
 * A scene with nothing to draw is skipped: topics with no topics, journeys
 * with no countries, rhythm with no sessions, wins with no count from the
 * team, voices with no rating or quote, shipped with no list, thanks with no
 * mentor.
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
    minutes: defineScene({
      key: 'minutes',
      durationMs: MINUTES_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 'b',
      ground: () => 'gold',
      select: selectMinutes,
      Component: MinutesScene,
    }),
    sessions: defineScene({
      key: 'sessions',
      durationMs: SESSIONS_SECONDS * 1000,
      initialMode: 'timeline',
      // Under reduced motion it reads in two still halves (reducedTime).
      minDwellSeconds: REDUCED_DWELL_SECONDS,
      wipe: 'l',
      ground: () => 'mintBright',
      select: selectSessions,
      Component: SessionsScene,
    }),
    topics: defineScene({
      key: 'topics',
      durationMs: TOPICS_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 'r',
      ground: () => 'blueTint',
      select: selectPlatformTopics,
      Component: TopicsScene,
    }),
    journeys: defineScene({
      key: 'journeys',
      durationMs: JOURNEYS_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 't',
      ground: () => 'blueDeep',
      select: selectJourneys,
      Component: JourneysScene,
    }),
    rhythm: defineScene({
      key: 'rhythm',
      durationMs: RHYTHM_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 'r',
      ground: () => 'violet',
      select: selectRhythm,
      Component: RhythmScene,
    }),
    wins: defineScene({
      key: 'wins',
      durationMs: WINS_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 'b',
      ground: () => 'green',
      select: selectWins,
      Component: WinsScene,
    }),
    voices: defineScene({
      key: 'voices',
      durationMs: VOICES_SECONDS * 1000,
      initialMode: 'timeline',
      // Under reduced motion the quotes read one at a time (reducedQuote).
      minDwellSeconds: VOICES_DWELL_SECONDS,
      wipe: 'l',
      ground: () => 'paper',
      select: selectVoices,
      Component: VoicesScene,
    }),
    shipped: defineScene({
      key: 'shipped',
      durationMs: SHIPPED_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 'b',
      ground: () => 'blue',
      select: selectShipped,
      Component: ShippedScene,
    }),
    thanks: defineScene({
      key: 'thanks',
      durationMs: THANKS_SECONDS * 1000,
      initialMode: 'timeline',
      // Under reduced motion its two lines read one after the other (reducedTime).
      minDwellSeconds: THANKS_DWELL_SECONDS,
      wipe: 'r',
      ground: () => 'page',
      select: selectThanks,
      Component: ThanksScene,
    }),
    outro: defineScene({
      key: 'outro',
      durationMs: OUTRO_SECONDS * 1000,
      initialMode: 'timeline',
      wipe: 'c',
      ground: () => 'navy',
      select: selectOutro,
      Component: OutroScene,
    }),
  },
  shows: (key, w) => SHOWS[key]?.(w) ?? true,
};
