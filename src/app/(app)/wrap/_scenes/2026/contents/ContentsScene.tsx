'use client';

import { useId, type CSSProperties } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { EVENT_CUES } from '@/lib/wrap/sound';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { GROUND_TONE } from '../../../_engine/grounds';
import grounds from '../../../_engine/grounds.module.css';
import type { SceneProps } from '../../../_engine/types';
import { ArchetypeStamp } from '../../../_parts/ArchetypeStamp';
import { Confetti } from '../shared/Confetti';
import { BREAK_LINES, CONTENTS_REST_T, contentsFrame, tileAt } from './contentsFrame';
import type { ContentsView } from './contentsView';
import styles from './ContentsScene.module.css';

const ROLE = { head: wrap.head, disp: wrap.disp, ital: wrap.ital } as const;
/** The break's line colours, by line (white, white, mint, white, pale mint, gold). */
const LINE_TONE = ['white', 'white', 'mint', 'white', 'paleMint', 'gold'] as const;

/**
 * Scene 3, the break and the contents (LetterV2.dc.html, as drawn): "Before
 * we begin" rises in with confetti, then a grid of what's inside, one tile per
 * scene this letter has; a tile jumps to its scene. At the end the first tile
 * grows to fill the page. Reduced motion: the grid at rest, every tile live.
 */
export function ContentsScene({ t, reduced, view, ctl }: SceneProps<ContentsView>) {
  const ringId = useId();
  const f = contentsFrame(reduced ? CONTENTS_REST_T : t, view.tiles.length);
  const lines = [...C.breakLines, C.breakYear(view.year)];
  const showBreak = f.breakOpacity > 0;

  return (
    <div className={styles.scene}>
      {showBreak && (
        <div
          className={styles.break}
          style={{ opacity: f.breakOpacity, transform: `translateY(${f.breakY.toFixed(1)}px)` }}
        >
          <div className={cx(wrap.mono, styles.kicker)} style={{ opacity: f.kicker }}>
            {C.beforeWeBegin}
          </div>
          <p className={styles.lines}>
            {lines.map((text, i) => {
              const l = BREAK_LINES[i];
              const m = f.lines[i];
              if (!l || !m) return null;
              return (
                <span key={i} className={styles.lineClip} style={{ marginTop: `${l.mt}px` }}>
                  <span
                    className={cx(ROLE[l.role], styles.line, styles[`size${l.size}`])}
                    data-tone={LINE_TONE[i]}
                    style={{
                      lineHeight: l.lh,
                      transform: `translateY(${m.y.toFixed(1)}px) rotate(${m.rotate.toFixed(2)}deg)`,
                    }}
                  >
                    {text}
                  </span>{' '}
                </span>
              );
            })}
          </p>
        </div>
      )}

      {f.shallOpacity > 0 && (
        <div
          className={styles.shall}
          style={{
            opacity: f.shallOpacity,
            transform: `scale(${f.shallScale.toFixed(3)}) rotate(${f.shallRotate.toFixed(1)}deg)`,
          }}
          aria-hidden
        >
          <svg
            width="156"
            height="156"
            viewBox="0 0 156 156"
            className={cx(wrap.spin, styles.ring)}
          >
            <path
              id={ringId}
              d="M78,78 m-62,0 a62,62 0 1,1 124,0 a62,62 0 1,1 -124,0"
              fill="none"
            />
            <text textLength="384" lengthAdjust="spacing">
              <textPath href={`#${ringId}`}>{C.shallWe}</textPath>
            </text>
          </svg>
          <div className={styles.disc}>
            <span className={cx(wrap.nudge, styles.arrow)}>
              <Icon name="arrow_forward" size={40} />
            </span>
          </div>
        </div>
      )}

      <div
        className={styles.head}
        style={{ opacity: f.headOpacity }}
        aria-hidden={f.headOpacity === 0}
      >
        <div className={cx(wrap.mono, styles.kicker)}>{C.insideLetter}</div>
        <h2 className={cx(wrap.head, styles.title)}>
          {C.worthLooking}
          <span className={cx(wrap.ital, styles.lookingBack)}>{C.lookingBack}</span>
        </h2>
      </div>

      {/* The tiles' own box: the page on the card, the right column when wide. */}
      <div className={styles.grid}>
        {view.tiles.map((tile, i) => {
          const tf = f.tiles[i];
          if (!tf) return null;
          const { x, y } = tileAt(i);
          const g = tf.grow;
          const bg: CSSProperties | undefined = g
            ? {
                transform: `translate(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px) scale(${g.sx.toFixed(4)}, ${g.sy.toFixed(4)})`,
                borderRadius: `${g.rx.toFixed(2)}px / ${g.ry.toFixed(2)}px`,
              }
            : undefined;
          const live = tf.active && tf.opacity > 0;
          return (
            <button
              key={tile.key}
              type="button"
              className={cx(styles.tile, wrap.focus, i === 0 && styles.first)}
              data-tone={GROUND_TONE[tile.ground]}
              style={{
                left: `${x}px`,
                top: `${y}px`,
                opacity: tf.opacity,
                transform: `translateY(${tf.y.toFixed(1)}px)`,
                pointerEvents: live ? 'auto' : 'none',
              }}
              aria-label={C.goTo(tile.label)}
              // Not reachable while it isn't there to see or tap.
              tabIndex={live ? 0 : -1}
              aria-hidden={live ? undefined : true}
              onClick={() => {
                ctl.cue(EVENT_CUES.tap);
                ctl.goTo(tile.key);
              }}
            >
              <span
                className={cx(grounds.ground, styles.tileGround)}
                data-ground={tile.ground}
                style={bg}
                aria-hidden
              />
              <span className={styles.tileIcon} style={{ opacity: tf.labels }}>
                {tile.archetype ? (
                  // The button's name says where it goes; the stamp is the picture.
                  <ArchetypeStamp
                    archetype={tile.archetype}
                    year={view.year}
                    size="sm"
                    decorative
                  />
                ) : (
                  <Icon name={tile.icon} size={32} filled={tile.key === 'rating'} />
                )}
              </span>
              <span className={cx(wrap.head, styles.tileLabel)} style={{ opacity: tf.labels }}>
                {tile.label}
              </span>
            </button>
          );
        })}
      </div>

      <Confetti pieces={f.confetti} />
    </div>
  );
}
