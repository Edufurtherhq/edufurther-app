import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { definePage, type CarouselRegistry } from '../types';
import type { CarouselGround } from './CarouselPage';
import { ArchetypePage } from './pages/ArchetypePage';
import { ConsistencyPage } from './pages/ConsistencyPage';
import { LetterPage } from './pages/LetterPage';
import { MinutesPage } from './pages/MinutesPage';
import { ReachPage } from './pages/ReachPage';
import { PsPage } from './pages/PsPage';
import { RatingPage } from './pages/RatingPage';
import { RhythmPage } from './pages/RhythmPage';
import { SharePage } from './pages/SharePage';
import { TopicsPage } from './pages/TopicsPage';
import {
  selectArchetypePage,
  selectConsistencyPage,
  selectLetterPage,
  selectMinutesPage,
  selectReachPage,
  selectPsPage,
  selectRatingPage,
  selectRhythmPage,
  selectSharePage,
  selectTopicsPage,
} from './pageViews';

const consistency = definePage({
  key: 'consistency',
  ground: 'blueTint',
  label: C.label.consistency,
  select: selectConsistencyPage,
  Component: ConsistencyPage,
});

/**
 * The 2026 carousel's pages by `carousel_pages` key (CarouselV2/V3.dc.html).
 * The backend picks and orders them (never share and topics both); a key
 * missing here, or a page this letter can't draw (no rating, no archetype),
 * is skipped and the rest renumber. A v1
 * letter's `momentum` draws the consistency page: the backend agreed (13 Dec)
 * the carousel shows the year as the consistency scene does, without V3's
 * momentum line.
 */
export const CAROUSEL_2026: CarouselRegistry<WrapLetter, CarouselGround> = {
  letter: definePage({
    key: 'letter',
    ground: 'blue',
    label: C.label.letter,
    select: selectLetterPage,
    Component: LetterPage,
  }),
  minutes: definePage({
    key: 'minutes',
    ground: 'blueDeep',
    label: C.label.minutes,
    select: selectMinutesPage,
    Component: MinutesPage,
  }),
  reach: definePage({
    key: 'reach',
    ground: 'mint',
    label: C.label.reach,
    select: selectReachPage,
    Component: ReachPage,
  }),
  consistency,
  momentum: { ...consistency, key: 'momentum' },
  rhythm: definePage({
    key: 'rhythm',
    ground: 'violet',
    label: C.label.rhythm,
    select: selectRhythmPage,
    Component: RhythmPage,
  }),
  share: definePage({
    key: 'share',
    ground: 'forest',
    label: C.label.share,
    select: selectSharePage,
    Component: SharePage,
  }),
  topics: definePage({
    key: 'topics',
    ground: 'mintTint',
    label: C.label.topics,
    select: selectTopicsPage,
    Component: TopicsPage,
  }),
  rating: definePage({
    key: 'rating',
    ground: 'paper',
    label: C.label.rating,
    select: selectRatingPage,
    Component: RatingPage,
  }),
  archetype: definePage({
    key: 'archetype',
    ground: 'gold',
    label: C.label.archetype,
    select: selectArchetypePage,
    Component: ArchetypePage,
  }),
  ps: definePage({
    key: 'ps',
    ground: 'navy',
    label: C.label.ps,
    select: selectPsPage,
    Component: PsPage,
  }),
};
