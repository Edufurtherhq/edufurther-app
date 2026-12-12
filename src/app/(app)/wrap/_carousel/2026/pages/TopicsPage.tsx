import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { formatCount, inSentence } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import type { PageProps } from '../../types';
import { riseStyle } from '../pageMotion';
import type { TopicsPageView } from '../pageViews';
import styles from './TopicsPage.module.css';

/**
 * Page 6, topics (CarouselV3, when the backend sends topics in share's
 * place). v1: the top topic's share, then up to five topics as bars, the top
 * one bold and blue. v2: the top topic's sessions, as the letter says them:
 * a count, never a percentage, so no bars.
 */
export function TopicsPage({ view, m, ctx }: PageProps<TopicsPageView>) {
  const top = view.kind === 'pct' ? view.topics[0]! : view.top;
  const topic = inSentence(top.displayName);
  return (
    <>
      <div className={cx(wrap.mono, styles.kicker)}>{C.topicsKicker}</div>
      <div className={styles.top} style={riseStyle(m.e1)}>
        {view.kind === 'pct' ? (
          <>
            <div className={cx(wrap.disp, styles.figure)}>
              {view.topics[0]!.pct}
              <span className={styles.sign}>%</span>
            </div>
            <p className={cx(wrap.head, styles.of)}>{C.topicsPct(ctx.first, topic)}</p>
          </>
        ) : (
          <>
            <div className={cx(wrap.disp, styles.figure)}>{formatCount(view.top.sessions)}</div>
            <p className={cx(wrap.head, styles.of)}>
              {C.topicsCount(view.top.sessions, ctx.first, topic)}
            </p>
          </>
        )}
      </div>
      {view.kind === 'pct' && (
        <div
          className={styles.rows}
          role="img"
          aria-label={C.topicsChart(
            view.topics.map((t) => C.topicPart(t.displayName, t.pct)).join(', '),
          )}
          style={riseStyle(m.e2)}
        >
          {view.topics.map((t, i) => (
            <div key={t.slug} className={styles.row} data-top={i === 0 || undefined}>
              <div className={styles.label} aria-hidden>
                <span>{t.displayName}</span>
                <span className={cx(wrap.mono, styles.rowPct)}>{t.pct}%</span>
              </div>
              <div className={styles.track}>
                <div
                  className={styles.bar}
                  style={{
                    width: `${Math.min(100, Math.max(0, t.pct))}%`,
                    transform: `scaleX(${m.e2.opacity.toFixed(3)})`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
