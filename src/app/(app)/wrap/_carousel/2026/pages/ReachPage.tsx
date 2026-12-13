import { WRAP_COPY } from '@/lib/copy/wrap';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { formatCount } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { MenteeCard } from '../../../_scenes/2026/reach/MenteeCard';
import {
  CARD_MAX,
  dotCounts,
  fan,
  goldIndices,
  type ReachView,
} from '../../../_scenes/2026/reach/reachFrame';
import { PersonFigure } from '../../../_scenes/2026/shared/PersonFigure';
import type { PageProps } from '../../types';
import { riseStyle } from '../pageMotion';
import styles from './ReachPage.module.css';

// CarouselV3's fan of five at 112×160, by place from left (-1) to right (1).
const FAN_X = [-104, -52, 0, 52, 104];
const FAN_R = [-15, -7.5, 0, 7.5, 15];
const FAN_Y = [24, 7, 0, 7, 24];

const CARD_CLASSES = {
  card: styles.card ?? '',
  person: styles.person ?? '',
  future: styles.future ?? '',
  number: styles.cardNo ?? '',
};

/**
 * Page 3, mentees (CarouselV2 grid / V3 fanned cards, as `rules.mentees_view`
 * picks): the count, "mentees trusted {First}…", then a card per mentee or a
 * grid of people with the ones who came back in gold. No mentee is named:
 * the cards say "Future 01", the grid is figures.
 */
export function ReachPage({ view, m, ctx }: PageProps<ReachView>) {
  const cards = view.layout === 'cards';
  const total = formatCount(view.mentees);
  return (
    <>
      <div className={cx(wrap.mono, styles.kicker)}>{WRAP_COPY.reachKicker}</div>
      <div className={styles.top} data-layout={view.layout} style={riseStyle(m.e1)}>
        <div className={cx(wrap.disp, styles.count)}>{total}</div>
        <p className={cx(wrap.head, styles.trusted)}>{C.trusted(view.mentees, ctx.first)}</p>
      </div>
      {cards ? <Fan n={Math.min(view.mentees, CARD_MAX)} m={m} /> : <Dots view={view} m={m} />}
    </>
  );
}

function Fan({ n, m }: { n: number; m: PageProps<ReachView>['m'] }) {
  return (
    <div
      className={styles.fan}
      role="img"
      aria-label={WRAP_COPY.reachCards(n)}
      style={riseStyle(m.e2)}
    >
      {Array.from({ length: n }, (_, i) => {
        const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
        return (
          <MenteeCard
            key={i}
            index={i}
            classes={CARD_CLASSES}
            style={{
              transform: `translate(${fan(FAN_X, u).toFixed(1)}px, ${fan(FAN_Y, u).toFixed(1)}px) rotate(${fan(FAN_R, u).toFixed(2)}deg)`,
            }}
          />
        );
      })}
    </div>
  );
}

function Dots({ view, m }: { view: ReachView; m: PageProps<ReachView>['m'] }) {
  const { count, gold } = dotCounts(view.mentees, view.returning);
  const golden = goldIndices(count, gold);
  return (
    <>
      <div
        className={styles.dots}
        role="img"
        aria-label={WRAP_COPY.reachDots(view.mentees, view.returning)}
        style={riseStyle(m.e2)}
      >
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={styles.dot} data-gold={golden.has(i) || undefined}>
            <PersonFigure />
          </span>
        ))}
      </div>
      {view.returning > 0 && (
        <p className={cx(wrap.head, styles.back)} style={riseStyle(m.e3)}>
          <span className={styles.pill}>{WRAP_COPY.cameBack(view.returning)}</span>
          {C.cameBackRest}
        </p>
      )}
    </>
  );
}
