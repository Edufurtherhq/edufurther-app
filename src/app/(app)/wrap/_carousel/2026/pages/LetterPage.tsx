import { WRAP_COPY } from '@/lib/copy/wrap';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { WrapSeal } from '../../../_parts/WrapSeal';
import type { PageProps } from '../../types';
import { riseStyle } from '../pageMotion';
import type { LetterPageView } from '../pageViews';
import styles from './LetterPage.module.css';

/**
 * Page 1, the letter (CarouselV2/V3): "To whom it may concern, It is my
 * privilege to recommend {First}.", the seal and "Swipe →". A founding mentor
 * also wears their first stamp's words as a chip (V3).
 */
export function LetterPage({ view, m, ctx }: PageProps<LetterPageView>) {
  return (
    <>
      <div className={cx(wrap.air, styles.stripe)} aria-hidden />
      <div className={cx(wrap.mono, styles.kicker)} style={riseStyle(m.e1)}>
        {C.letterKicker(ctx.year)}
      </div>
      <div className={styles.words} style={riseStyle(m.e1)}>
        <p className={cx(wrap.ital, styles.concern)}>{WRAP_COPY.concern}</p>
        <p className={cx(wrap.head, styles.recommend)}>
          {C.recommend}
          <span className={styles.name}>{ctx.first}.</span>
        </p>
        {view.chip && (
          <div className={styles.chip}>
            <span className={cx(wrap.mono, styles.chipText)}>
              {C.chip(view.chip.name, view.chip.sub)}
            </span>
          </div>
        )}
      </div>
      {/* The year as a watermark: drawn by CSS from data-year, so it is
          decoration (12% white, under WCAG's contrast floor by design), not
          text a contrast check or a reader picks up. */}
      <div
        className={cx(wrap.disp, styles.year)}
        style={riseStyle(m.e2)}
        data-year={ctx.year}
        aria-hidden
      />
      <div
        className={styles.sealAt}
        style={{ transform: `rotate(-8deg) scale(${m.seal.toFixed(3)})` }}
      >
        <WrapSeal year={ctx.year} size="page" className={styles.seal} />
      </div>
      <div className={cx(wrap.mono, styles.swipe)} style={riseStyle(m.e3)} aria-hidden>
        {C.swipe}
      </div>
    </>
  );
}
