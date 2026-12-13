import type { CSSProperties } from 'react';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { ArchetypeStamp } from '../../../_parts/ArchetypeStamp';
import { SPARK, isLongWord } from '../../../_scenes/2026/archetype/archetypeFrame';
import type { PageProps } from '../../types';
import type { ArchetypePageView } from '../pageViews';
import { riseStyle } from '../pageMotion';
import styles from './ArchetypePage.module.css';

/** CarouselV2/V3's twinkles: left, top, size (px), period and delay (s). */
const SPARKLES: readonly (readonly [number, number, number, number, number])[] = [
  [30, 90, 9, 2.2, 0],
  [380, 110, 7, 1.8, 0.4],
  [60, 300, 6, 2.6, 0.9],
  [390, 330, 10, 2.0, 0.2],
  [24, 430, 7, 2.4, 1.1],
  [350, 460, 6, 1.9, 0.6],
  [200, 70, 5, 2.8, 1.4],
  [300, 200, 5, 2.1, 0.8],
];

/**
 * Page 8, the archetype (CarouselV2/V3 "mentor signature"): the gold light
 * and rays, the archetype's stamp (the shared one, as the letter draws it),
 * its name and its line said about the mentor (wrapCarousel archetypeLine).
 */
export function ArchetypePage({ view, m, ctx }: PageProps<ArchetypePageView>) {
  const long = isLongWord(view.word);
  return (
    <>
      <div className={styles.gold} aria-hidden />
      <div
        className={cx(styles.rays, wrap.rays)}
        style={ctx.still ? { animationPlayState: 'paused' } : undefined}
        aria-hidden
      />
      <div className={styles.sparkles} aria-hidden>
        {SPARKLES.map(([x, y, size, period, delay], i) => (
          <svg
            key={i}
            width={size}
            height={size}
            viewBox="0 0 10 10"
            className={cx(styles.spark, wrap.twinkle)}
            style={
              {
                left: x,
                top: y,
                '--wrap-anim-duration': `${period}s`,
                // Still (the PDF): each held part-way through its own twinkle,
                // so the page keeps the design's scatter of bright and dim.
                '--wrap-anim-delay': ctx.still ? `${-(delay + period / 2)}s` : `${delay}s`,
                ...(ctx.still && { animationPlayState: 'paused' }),
              } as CSSProperties
            }
          >
            <path d={SPARK} />
          </svg>
        ))}
      </div>
      <div className={cx(wrap.mono, styles.signature)}>{C.signature(ctx.first, ctx.year)}</div>
      <div className={styles.badge} style={{ transform: `scale(${m.seal.toFixed(3)})` }}>
        {/* Named below, so the stamp is decorative here. */}
        <ArchetypeStamp
          archetype={view.stamp}
          year={view.year}
          size="lg"
          decorative
          className={styles.stamp}
        />
      </div>
      <div className={styles.reveal} style={riseStyle(m.e2)}>
        <p className={cx(wrap.disp, styles.name)} data-long={long || undefined}>
          {view.article && `${view.article} `}
          <span className={cx(wrap.ital, styles.word)}>{view.word}</span>
        </p>
        {view.line && <p className={styles.line}>{view.line}</p>}
      </div>
    </>
  );
}
