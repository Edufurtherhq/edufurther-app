import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { dayIcon } from '../../_parts/dayIcon';
import { stampGlyph } from '../../_parts/stampStyle';
import { topicIcon } from '../../_scenes/topicIcons';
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
  icon: 'calendar_month',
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
    icon: 'mail',
    select: selectLetterPage,
    Component: LetterPage,
  }),
  minutes: definePage({
    key: 'minutes',
    ground: 'blueDeep',
    label: C.label.minutes,
    icon: 'schedule',
    select: selectMinutesPage,
    Component: MinutesPage,
  }),
  reach: definePage({
    key: 'reach',
    ground: 'mint',
    label: C.label.reach,
    icon: 'groups',
    select: selectReachPage,
    Component: ReachPage,
  }),
  consistency,
  // CarouselV3 names this page Momentum, with its own thumbnail glyph.
  momentum: { ...consistency, key: 'momentum', icon: 'trending_up' },
  rhythm: definePage({
    key: 'rhythm',
    ground: 'violet',
    label: C.label.rhythm,
    // A weekend favourite gets the weekend glyph (CarouselV3), a weekday the week's (V2).
    icon: (l) => dayIcon(l.figures.favouriteDay),
    select: selectRhythmPage,
    Component: RhythmPage,
  }),
  share: definePage({
    key: 'share',
    ground: 'forest',
    label: C.label.share,
    icon: 'pie_chart',
    select: selectSharePage,
    Component: SharePage,
  }),
  topics: definePage({
    key: 'topics',
    ground: 'mintTint',
    label: C.label.topics,
    // The top topic's own glyph (CarouselV3 draws document preparation's).
    icon: (l) => topicIcon(l.figures.topTopic?.key ?? l.figures.topics[0]?.slug ?? ''),
    select: selectTopicsPage,
    Component: TopicsPage,
  }),
  rating: definePage({
    key: 'rating',
    ground: 'paper',
    label: C.label.rating,
    icon: 'star',
    select: selectRatingPage,
    Component: RatingPage,
  }),
  archetype: definePage({
    key: 'archetype',
    ground: 'gold',
    label: C.label.archetype,
    // The archetype's own glyph, as its stamp draws it (CarouselV2 anchor, V3 history_edu).
    icon: (l) => stampGlyph(l.content.archetype?.icon ?? '', 'history_edu'),
    select: selectArchetypePage,
    Component: ArchetypePage,
  }),
  ps: definePage({
    key: 'ps',
    ground: 'navy',
    label: C.label.ps,
    icon: 'flight',
    select: selectPsPage,
    Component: PsPage,
  }),
};
