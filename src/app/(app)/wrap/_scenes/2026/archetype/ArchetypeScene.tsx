'use client';

import type { CSSProperties } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { SPARKLES, archetypeFrame, isLongWord, type ArchetypeView } from './archetypeFrame';
import styles from './ArchetypeScene.module.css';

const SPARK =
  'M5,0 C5.4,3.6 6.4,4.6 10,5 C6.4,5.4 5.4,6.4 5,10 C4.6,6.4 3.6,5.4 0,5 C3.6,4.6 4.6,3.6 5,0 Z';
const DRUM = [styles.drumBlue, styles.drumMint, styles.drumGold, styles.drumMint, styles.drumBlue];

/**
 * Scene 10, the archetype (LetterV2/V3.dc.html): "We call mentors like you…",
 * a drumroll, then the ground turns gold and the archetype's stamp lands with
 * its name and line. The stamp carries the archetype's own glyph (the design
 * drew each archetype's art by hand; the content file names an icon).
 */
export function ArchetypeScene({ t, reduced, view }: SceneProps<ArchetypeView | null>) {
  // Reduced motion: the badge at rest, named (the final frame).
  const f = archetypeFrame(reduced ? 1 : t);
  if (!view) return null;
  const long = isLongWord(view.word);
  return (
    <div className={styles.scene}>
      <div className={styles.gold} style={{ opacity: f.goldOpacity }} aria-hidden />
      <div className={cx(styles.rays, wrap.rays)} style={{ opacity: f.raysOpacity }} aria-hidden />
      <div className={styles.sparkles} style={{ opacity: f.sparklesOpacity }} aria-hidden>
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
                '--wrap-anim-duration': `${period / 2}s`,
                '--wrap-anim-delay': `${delay}s`,
              } as CSSProperties
            }
          >
            <path d={SPARK} />
          </svg>
        ))}
      </div>

      <div
        className={styles.call}
        style={{ opacity: f.callOpacity, transform: `translateY(${f.callY.toFixed(1)}px)` }}
      >
        <p className={cx(wrap.head, styles.callText)}>
          {C.callLead}
          <span className={cx(wrap.ital, styles.likeYou)}>{C.callLikeYou}</span>
        </p>
      </div>

      <div className={styles.drum} style={{ opacity: f.drumOpacity }}>
        <p className={cx(wrap.ital, styles.drumText)}>{C.drumroll}</p>
        <div className={styles.drumDots} aria-hidden>
          {DRUM.map((tone, i) => (
            <span
              key={i}
              className={cx(styles.drumDot, tone, wrap.bob)}
              style={{ '--wrap-anim-delay': `${i * 0.1}s` } as CSSProperties}
            />
          ))}
        </div>
      </div>

      <div
        className={styles.badge}
        style={{
          opacity: f.badgeOpacity,
          transform: `scale(${f.badgeScale.toFixed(3)}) rotate(${f.badgeRotate.toFixed(2)}deg)`,
        }}
        aria-hidden
      >
        <div className={cx(wrap.pf, styles.perf)}>
          <div className={styles.face}>
            <svg width="238" height="290" viewBox="0 0 200 240" preserveAspectRatio="none">
              <rect x="8" y="8" width="184" height="224" rx="3" className={styles.frame} />
              <rect x="12" y="12" width="176" height="216" rx="2" className={styles.frameInner} />
              <circle cx="100" cy="122" r="74" className={styles.halo} />
              <circle cx="100" cy="47" r="3" className={styles.pin} />
            </svg>
            <span className={styles.glyph}>
              <Icon name={view.icon} size={36} />
            </span>
          </div>
        </div>
      </div>

      <div className={styles.reveal}>
        <div className={cx(wrap.mono, styles.signature)} style={{ opacity: f.nameOpacity }}>
          {C.signature(view.year)}
        </div>
        <h2
          className={cx(wrap.disp, styles.name, long && styles.nameLong)}
          style={{ opacity: f.nameOpacity, transform: `translateY(${f.nameY.toFixed(1)}px)` }}
        >
          {view.article && `${view.article} `}
          <span className={cx(wrap.ital, styles.word)}>{view.word}</span>
        </h2>
        <p className={styles.line} style={{ opacity: f.lineOpacity }}>
          {view.line}
        </p>
        {/* One sentence for a screen reader, whatever has faded in so far. */}
        <p className="sr-only">{C.archetypeSaid(view.article, view.word, view.line)}</p>
      </div>
    </div>
  );
}
