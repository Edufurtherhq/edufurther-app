import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { weekdayName } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { fractionOf, sessionsIn, type RhythmView } from '../../../_scenes/2026/rhythm/rhythmFrame';
import { stampDrop } from '../../../_scenes/2026/frame';
import { WeekArt } from '../../../_scenes/2026/rhythm/RhythmScene';
import { Stamp } from '../../../_scenes/2026/stamp/Stamp';
import type { PageProps } from '../../types';
import { riseStyle } from '../pageMotion';
import styles from './RhythmPage.module.css';
import { isWeekend } from '../../../_parts/dayIcon';

/** The stamp at rest and flat on the page, as the design draws it: no shadow. */
const LAID = { ...stampDrop(1), shadowAlpha: 0 };

/** ISO Saturday and Sunday: a weekend favourite's stamp is gold (CarouselV3), a weekday's mint (V2). */

/**
 * Page 5, rhythm (CarouselV2/V3): the favourite day, its share, and stamp 3
 * with "That makes {First} a {stamp}." A long day name ("Wednesday") draws
 * smaller, as V2 against V3's "Sunday".
 */
export function RhythmPage({ view, m, ctx }: PageProps<RhythmView>) {
  const day = weekdayName(view.favouriteDay);
  const share = C.dayShare(fractionOf(view.favouriteDayPct), view.favouriteDayPct, day, ctx.first);
  const stamp = view.stamp;
  return (
    <>
      <div className={cx(wrap.mono, styles.kicker)}>{C.rhythmKicker}</div>
      <div className={styles.top} style={riseStyle(m.e1)}>
        <p className={cx(wrap.ital, styles.ask)}>{C.favouriteAsk(ctx.first)}</p>
        <p className={cx(wrap.disp, styles.day)} data-long={day.length > 7 || undefined}>
          {day}.
        </p>
        <div className={styles.underline} aria-hidden />
        <p className={styles.share}>
          {sessionsIn(view.weekdays) === 1 ? (
            C.daySingle(day, ctx.first)
          ) : (
            <>
              {share.lead}
              <span className={styles.pct}>{share.pct}</span>
              {share.rest}
            </>
          )}
        </p>
      </div>
      {stamp && (
        <>
          <div
            className={styles.stampAt}
            style={{ transform: `rotate(5deg) scale(${m.seal.toFixed(3)})` }}
            aria-hidden
          >
            <Stamp
              name={stamp.name}
              sub={stamp.sub}
              face={isWeekend(view.favouriteDay) ? 'gold' : 'mint'}
              nameSize={24}
              tilt={0}
              drop={LAID}
              size="card"
              art={<WeekArt weekdays={view.weekdays} favourite={view.favouriteDay} />}
              icon={stamp.icon}
              badge={stamp.key}
            />
          </div>
          <p className={cx(wrap.head, styles.makes)} style={riseStyle(m.e3)}>
            {C.makes(ctx.first, stamp.name)}
            <span className={cx(wrap.ital, styles.stampName)}>{stamp.name}.</span>
          </p>
        </>
      )}
    </>
  );
}
