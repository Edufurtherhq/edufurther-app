'use client';

import type { CSSProperties } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { topicIcon } from '../../topicIcons';
import { Figure } from '../Figure';
import { figureFit, px } from '../motion';
import { Sweep } from '../Sweep';
import ty from '../type.module.css';
import { lastWord } from '../words';
import { barShares, topicsFrame, type TopicsView } from './topicsFrame';
import styles from './TopicsScene.module.css';

/** The card's ring, on its 150 box: centre 75, radius 62, a 16 stroke. */
const C0 = 75;
const R = 62;

/**
 * Scene 7, the topics (PlatformWrap.dc.html s4b): what mentees booked
 * most. The top topic on a blue card, its share filling a ring; the rest in
 * a list with bars. The card's glyph is the topic's (topicIcon, a generic
 * one for a slug the map doesn't know). Read as one heading; the drawn
 * pieces are hidden from screen readers. Reduced motion: the last frame.
 */
export function TopicsScene({ t, reduced, view }: SceneProps<TopicsView>) {
  const f = topicsFrame(reduced ? 1 : t, view);
  const top = view.topics[0];
  if (!top) return null;
  const [lead, last] = lastWord(top.name);
  const shares = barShares(view.topics);
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">{C.topicsHeading(view.topics)}</h2>

      <div className={cx(wrap.mono, ty.mono, styles.kicker)} aria-hidden>
        {C.topicsKicker}
      </div>

      <div
        className={styles.card}
        style={{
          opacity: f.cardOpacity,
          transform: `translateY(${px(f.cardY)}) scale(${f.cardScale.toFixed(3)})`,
        }}
        aria-hidden
      >
        <svg width="150" height="150" viewBox="0 0 150 150" className={styles.ring}>
          <circle cx={C0} cy={C0} r={R} className={styles.track} />
          <Sweep cx={C0} cy={C0} r={R + 16} turn={f.ring}>
            <circle cx={C0} cy={C0} r={R} className={styles.arc} />
          </Sweep>
          {/* The arc's round ends: one at 12 o'clock, one riding its tip. */}
          {f.ring > 0 && (
            <>
              <circle cx={C0} cy={C0 - R} r="8" className={styles.cap} />
              <circle
                cx={C0}
                cy={C0 - R}
                r="8"
                className={styles.cap}
                transform={`rotate(${(f.ring * 360).toFixed(2)} ${C0} ${C0})`}
              />
            </>
          )}
        </svg>
        <Icon name={topicIcon(top.slug)} size={40} className={styles.icon} />
        <div className={cx(wrap.mono, ty.mono, styles.rank)}>{C.topicsTop}</div>
        <div
          className={cx(wrap.disp, ty.disp, ty.figure, styles.pct)}
          style={{ '--wrap-fit': figureFit(`${top.pct}%`, 2.6) } as CSSProperties}
        >
          <Figure n={f.topPct} />%
        </div>
        <div className={cx(wrap.head, ty.head, styles.name)}>
          {lead}
          <span className={cx(wrap.ital, ty.ital, styles.nameEnd)}>{last}</span>
        </div>
      </div>

      <div className={styles.list} aria-hidden>
        {view.topics.slice(1).map((x, i) => {
          const row = f.rows[i]!;
          return (
            <div
              key={x.slug}
              style={{ opacity: row.opacity, transform: `translateX(${px(row.x)})` }}
            >
              <div className={styles.rowHead}>
                <span className={styles.rowName}>{x.name}</span>
                <span className={cx(wrap.head, ty.head, styles.rowPct)}>
                  {Math.round(x.pct * row.grow)}%
                </span>
              </div>
              <div className={styles.bar}>
                <div
                  className={styles.fill}
                  style={{
                    width: `${((shares[i] ?? 0) * 100).toFixed(1)}%`,
                    transform: `scaleX(${row.grow.toFixed(3)})`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
