import { WRAP_COPY } from '@/lib/copy/wrap';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { WrapSeal } from '../../../_parts/WrapSeal';
import type { PageProps } from '../../types';
import { riseStyle } from '../pageMotion';
import type { PsPageView } from '../pageViews';
import styles from './PsPage.module.css';

/**
 * Page 9, the P.S. (CarouselV2/V3): an airmail-edged card, the mentor's
 * invitation to book them, the seal and their profile's address.
 */
export function PsPage({ view, m, ctx }: PageProps<PsPageView>) {
  return (
    <>
      <div className={cx(wrap.air, styles.edge)} aria-hidden />
      <div className={styles.card} aria-hidden />
      <div className={styles.words} style={riseStyle(m.e1)}>
        <div className={cx(wrap.mono, styles.ps)}>{WRAP_COPY.ps}</div>
        <p className={cx(wrap.head, styles.ask)}>{C.psAsk(view.applyYear)}</p>
        <p className={cx(wrap.ital, styles.book)}>{C.psBook}</p>
      </div>
      <div
        className={styles.sealAt}
        style={{ transform: `rotate(-6deg) scale(${m.seal.toFixed(3)})` }}
      >
        <WrapSeal year={ctx.year} size="page" className={styles.seal} />
      </div>
      <div className={cx(wrap.mono, styles.url, styles[view.urlSize])} style={riseStyle(m.e3)}>
        {view.url}
      </div>
    </>
  );
}
