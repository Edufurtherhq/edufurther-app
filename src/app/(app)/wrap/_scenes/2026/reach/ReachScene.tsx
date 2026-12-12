import type { CSSProperties } from 'react';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatCount } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { reachFrame, type ReachView } from './reachFrame';
import styles from './ReachScene.module.css';

/** The cards' colourings, left to right (LetterV3 CB); v2's sixth card is mint. */
const CARD_TONES = ['deep', 'white', 'navy', 'gold', 'blue', 'mint'] as const;

/**
 * Scene 5, reach (LetterV2 dots / LetterV3 cards; see reachFrame). It holds
 * still for reading (dwell), counting the mentees up as it lands.
 */
export function ReachScene({ t, reduced, view }: SceneProps<ReachView>) {
  const f = reachFrame(reduced ? 1 : t, view);
  const back = view.layout === 'dots' && view.returning > 0;

  return (
    <div className={styles.scene} data-layout={view.layout}>
      <p className="sr-only">{C.reachSaid(view.mentees)}</p>
      <div className={styles.top}>
        <div className={cx(wrap.mono, styles.kicker)}>{C.reachKicker}</div>
        <div className={cx(wrap.disp, styles.count)} aria-hidden>
          {formatCount(f.count)}
        </div>
        <div className={cx(wrap.head, styles.sub)} style={{ opacity: f.subOpacity }} aria-hidden>
          {C.reachSub(view.mentees)}
        </div>

        {view.layout === 'dots' && (
          <>
            {back && (
              <div className={cx(wrap.head, styles.back)} style={{ opacity: f.backOpacity }}>
                <span className={styles.pill}>{C.cameBack(view.returning)}</span>
                {C.cameBackRest}
              </div>
            )}
            <div
              className={styles.dots}
              role="img"
              aria-label={C.reachDots(view.mentees, view.returning)}
            >
              {f.dots.map((d, i) => (
                <div
                  key={i}
                  className={cx(styles.dot, d.gold && wrap.halo)}
                  data-gold={d.gold || undefined}
                  style={{ opacity: d.opacity, transform: `scale(${d.scale.toFixed(3)})` }}
                >
                  <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
                    <circle cx="17" cy="10" r="6.5" />
                    <path d="M5,32 C5,23 10,18.5 17,18.5 C24,18.5 29,23 29,32 Z" />
                  </svg>
                </div>
              ))}
            </div>
            {back && (
              <p className={styles.caption} style={{ opacity: f.captionOpacity }}>
                {C.reachCaption}
              </p>
            )}
          </>
        )}
      </div>

      {view.layout === 'cards' && (
        <div className={styles.fan} role="img" aria-label={C.reachCards(f.cards.length)}>
          {f.cards.map((c, i) => {
            const style: CSSProperties = {
              opacity: c.shown ? 1 : 0,
              transform: `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px) rotate(${c.rotate.toFixed(2)}deg)`,
            };
            return (
              <div key={i} className={styles.card} data-tone={CARD_TONES[i]} style={style}>
                <svg
                  width="72"
                  height="70"
                  viewBox="0 0 72 70"
                  aria-hidden
                  className={styles.person}
                >
                  <circle cx="36" cy="20" r="17" opacity="0.85" />
                  <path d="M4,70 C4,48 18,40 36,40 C54,40 68,48 68,70 Z" />
                </svg>
                <div className={cx(wrap.mono, styles.future)}>{C.future}</div>
                <div className={cx(wrap.disp, styles.cardNo)}>{String(i + 1).padStart(2, '0')}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
