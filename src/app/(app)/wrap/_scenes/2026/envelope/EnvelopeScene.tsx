'use client';

import { useId, useState, type CSSProperties } from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { typed } from '../../../_engine/timeline';
import type { SceneProps } from '../../../_engine/types';
import { envelopeFrame } from './envelopeFrame';
import styles from './EnvelopeScene.module.css';

/** The opening's length after "Open my envelope" (LetterV2 anim(9000)). */
export const OPEN_MS = 9000;

export type EnvelopeView = {
  firstName: string;
  year: number;
  /** "1 December 2026": the letterhead date. */
  dated: string;
};

const FLAP = 'M0,8 Q0,0 8,0 L312,0 Q320,0 320,8 L170,112 Q160,119 150,112 Z';

/**
 * Scene 0, the envelope (LetterV2.dc.html, as drawn). It waits on "Open my
 * envelope": that first tap starts sound, then the 9 s opening plays and the
 * letter moves on. Reopening the letter starts here again (PRD 32).
 */
export function EnvelopeScene({ t, reduced, view, ctl }: SceneProps<EnvelopeView>) {
  const [opened, setOpened] = useState(false);
  const ringId = useId();
  const f = envelopeFrame(t, opened);
  const px = (n: number) => `${n.toFixed(1)}px`;

  const open = () => {
    if (opened) return;
    ctl.firstTap();
    ctl.cueState({ done: true });
    setOpened(true);
    ctl.setMode('timeline', OPEN_MS);
  };

  // Moved by transform, never by top: the design's positions, drawn on the
  // compositor, so the motion is no layout shift (CLS) and no relayout a frame.
  const env: CSSProperties = {
    transform: `translateY(${px(f.envTop)}) rotate(${f.envRotate.toFixed(2)}deg)`,
    opacity: f.envOpacity,
  };
  const flap = (front: boolean): CSSProperties => ({
    transform: `perspective(900px) rotateX(${f.flapDeg}deg)`,
    opacity: f.flapFront === front ? 1 : 0,
  });
  const dear = C.dear(view.firstName);
  // Reduced motion: written in full, no caret.
  const dearText = reduced ? dear : typed(dear, f.dear);
  const bodyText = reduced ? C.envelopeBody : typed(C.envelopeBody, f.body);

  return (
    <div className={styles.scene}>
      <div className={styles.stripe} style={{ opacity: f.coverOpacity }} aria-hidden>
        <div className={cx(wrap.air, wrap.drift, styles.stripeRun)} />
      </div>

      <div
        className={styles.cover}
        style={{ opacity: f.coverOpacity, transform: `translateY(${px(f.coverY)})` }}
      >
        <h1 className={cx(wrap.disp, styles.title)}>
          {C.gotMail(view.firstName)}
          <span className={cx(wrap.ital, styles.mail)}>{C.mail}</span>
        </h1>
        <p className={styles.sub}>{C.arrived(view.year)}</p>
      </div>

      {/* The envelope's back and its open flap: behind the letter. */}
      <div className={styles.envelope} style={env} aria-hidden>
        <div className={styles.back} />
        <div className={styles.flap} style={flap(false)}>
          <svg width="320" height="120" viewBox="0 0 320 120" className={styles.svg}>
            <path d={FLAP} className={styles.flapBack} />
          </svg>
        </div>
      </div>

      {/* The letter, clipped to the envelope's mouth until it is out. */}
      <div className={styles.clip} style={{ height: px(f.clipHeight) }}>
        <div
          className={styles.letter}
          style={{
            transform: `translateY(${px(f.letterTop)}) scale(${f.letterScale.toFixed(3)})`,
          }}
          // Before opening it is inside the envelope: not read out yet.
          aria-hidden={!opened}
        >
          <div className={cx(wrap.air, styles.letterStripe)} />
          <div className={styles.letterBody}>
            <div className={cx(wrap.mono, styles.letterhead)}>
              <span>{C.letterhead}</span>
              <span>{view.dated}</span>
            </div>
            <div className={styles.concern}>
              {C.concern}
              <span className={styles.strike} style={{ width: px(f.strikeWidth) }} />
            </div>
            <div className={cx(wrap.ital, styles.dear)}>{dearText}</div>
            <p className={styles.body}>
              {bodyText}
              {!reduced && f.caret && <span className={wrap.caret} aria-hidden />}
            </p>
          </div>
        </div>
      </div>

      {/* The envelope's front, flap and seal: over the letter. */}
      <div className={styles.envelope} style={env} aria-hidden>
        <div className={cx(wrap.air, styles.front)} />
        <div className={styles.frontPaper} />
        <svg width="320" height="210" viewBox="0 0 320 210" className={styles.folds}>
          <path d="M9,201 L140,104 M311,201 L180,104" />
        </svg>
        <div className={styles.flap} style={flap(true)}>
          <svg width="320" height="120" viewBox="0 0 320 120" className={styles.flapShadow}>
            <path d={FLAP} className={styles.flapFront} />
            <path d="M10,6 L160,108 L310,6" className={styles.flapLine} />
          </svg>
        </div>
        <div
          className={styles.seal}
          style={{
            opacity: f.sealOpacity,
            transform: `scale(${f.sealScale.toFixed(3)}) rotate(${f.sealRotate.toFixed(1)}deg)`,
          }}
        >
          <svg width="128" height="128" viewBox="0 0 128 128" className={styles.ring}>
            <path id={ringId} d="M64,64 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" fill="none" />
            <text textLength="280" lengthAdjust="spacing">
              <textPath href={`#${ringId}`}>{C.sealRing(view.year)}</textPath>
            </text>
          </svg>
          <div className={styles.sealCentre}>
            <BrandLogo variant="mark" width={54} height={23} />
          </div>
        </div>
      </div>

      <div className={styles.action} style={{ opacity: f.coverOpacity }}>
        {!opened && (
          <button type="button" className={cx(wrap.btn, wrap.btnMint)} onClick={open}>
            {C.open}
            <Icon name="arrow_forward" size={22} />
          </button>
        )}
      </div>
    </div>
  );
}
