import type { CSSProperties } from 'react';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatCount } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { PersonFigure } from '../shared/PersonFigure';
import { MenteeCard } from './MenteeCard';
import { reachFrame, type ReachView } from './reachFrame';
import styles from './ReachScene.module.css';

const CARD_CLASSES = {
  card: styles.card ?? '',
  person: styles.person ?? '',
  future: styles.future ?? '',
  number: styles.cardNo ?? '',
};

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
                  <PersonFigure />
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
            return <MenteeCard key={i} index={i} classes={CARD_CLASSES} style={style} />;
          })}
        </div>
      )}
    </div>
  );
}
