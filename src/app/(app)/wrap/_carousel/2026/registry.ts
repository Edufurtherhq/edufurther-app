import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { definePage, type CarouselRegistry } from '../types';
import type { CarouselGround } from './CarouselPage';
import { ConsistencyPage } from './pages/ConsistencyPage';
import { LetterPage } from './pages/LetterPage';
import { MinutesPage } from './pages/MinutesPage';
import { ReachPage } from './pages/ReachPage';
import { RhythmPage } from './pages/RhythmPage';
import {
  selectConsistencyPage,
  selectLetterPage,
  selectMinutesPage,
  selectReachPage,
  selectRhythmPage,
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
 * The backend picks and orders them; a key missing here is skipped. A v1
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
};
