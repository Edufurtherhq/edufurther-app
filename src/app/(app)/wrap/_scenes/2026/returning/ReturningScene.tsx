import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatCount } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { PersonFigure } from '../shared/PersonFigure';
// Reach's page: the same kicker, number, people and caption (one drawing, two scenes).
import reach from '../reach/ReachScene.module.css';
import { returningFrame, type ReturningView } from './returningFrame';

/**
 * Came back for more (contract v2): how many mentees booked again, counted
 * up, then a gold figure for each. Built from reach's pieces; no design yet.
 * Reduced motion: the final frame.
 */
export function ReturningScene({ t, reduced, view }: SceneProps<ReturningView>) {
  const f = returningFrame(reduced ? 1 : t, view);
  return (
    <div className={reach.scene} data-layout="dots">
      <p className="sr-only">{C.returningSaid(view.returning)}</p>
      <div className={reach.top} aria-hidden>
        <div className={cx(wrap.mono, reach.kicker)}>{C.returningKicker}</div>
        <div className={cx(wrap.disp, reach.count)}>{formatCount(f.count)}</div>
        <div className={cx(wrap.head, reach.sub)} style={{ opacity: f.sub }}>
          {C.returningSub(view.returning)}
        </div>
        <div className={reach.dots}>
          {f.people.map((p, i) => (
            <div
              key={i}
              className={cx(reach.dot, f.glow && wrap.halo)}
              data-gold
              style={{ opacity: p.opacity, transform: `scale(${p.scale.toFixed(3)})` }}
            >
              <PersonFigure />
            </div>
          ))}
        </div>
        <p className={reach.caption} style={{ opacity: f.caption }}>
          {C.reachCaption}
        </p>
      </div>
    </div>
  );
}
