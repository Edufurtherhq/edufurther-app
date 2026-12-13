'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { EVENT_CUES } from '@/lib/wrap/sound';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { WrapSeal } from '../../../_parts/WrapSeal';
import { HOLD_MS, letterFrame, type LetterView } from './letterView';
import styles from './LetterScene.module.css';

/**
 * The wide page (a mentor's choice on a large screen, _shell/wrapLayout.ts):
 * the letter centred on the 780-tall canvas, as large as fits with the hint
 * below it, up to 1.5×. Its CSS reads --card-h and --wide-fit.
 */
const WIDE_ROOM = 780 - 2 * 24 - 56;
const WIDE_MAX = 1.5;
export const wideFit = (cardH: number) =>
  cardH > 0 ? Math.max(1, Math.min(WIDE_MAX, WIDE_ROOM / cardH)) : WIDE_MAX;

/** After sealing, a short timeline so the paper-fold cue plays (LetterV2 anim(500)). */
export const SEALED_MS = 500;

/**
 * The final letter (LetterV2/V3.dc.html scene 11): the letter of
 * recommendation on paper, signed by the team, with the mentor's P.S. once
 * their goals are set. Press and hold the seal to make it official (POST
 * …/me/seal); keyboard and assistive tech press it once. Sealed, the seal
 * turns and Share becomes the main button (the shell's).
 */
export function LetterScene({ t, reduced, view, ctl }: SceneProps<LetterView>) {
  const [sealed, setSealed] = useState(view.sealed);
  const [hold, setHold] = useState(0);
  const [busy, setBusy] = useState(false);
  const raf = useRef(0);
  const f = letterFrame(reduced ? 1 : t, sealed);
  const isSealed = sealed || view.sealed;

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // The card's drawn height (offsetHeight ignores transforms), for the wide fit.
  const cardRef = useRef<HTMLElement>(null);
  const [cardH, setCardH] = useState(0);
  useLayoutEffect(() => setCardH(cardRef.current?.offsetHeight ?? 0), [view.ps]);
  const fitVars = {
    '--card-h': `${cardH}px`,
    '--wide-fit': wideFit(cardH).toFixed(3),
  } as CSSProperties;

  const seal = async () => {
    if (isSealed || busy) return;
    setBusy(true);
    setHold(1);
    const outcome = await ctl.seal();
    setBusy(false);
    if (outcome === 'ok' || outcome === 'sealed') {
      setSealed(true);
      ctl.cueState({ done: true });
      ctl.setMode('hold', SEALED_MS);
    } else {
      setHold(0);
      ctl.toast(C.sealFailed);
    }
  };

  const start = () => {
    if (isSealed || busy || !view.canSeal) return;
    ctl.cue(EVENT_CUES.tap);
    cancelAnimationFrame(raf.current);
    const t0 = performance.now();
    const step = (now: number) => {
      const h = Math.min(1, (now - t0) / HOLD_MS);
      setHold(h);
      if (h >= 1) void seal();
      else raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  const stop = () => {
    cancelAnimationFrame(raf.current);
    if (!isSealed && !busy) setHold(0);
  };
  // A press with no pointer (Enter, Space, a screen reader): seal at once.
  const press = (e: MouseEvent) => {
    if (e.detail === 0) void seal();
  };

  const ring = isSealed ? 1 : hold;
  const sealTurn = isSealed ? 'rotate(-8deg)' : `scale(${(1 - 0.07 * hold).toFixed(3)})`;

  return (
    <div className={styles.scene} style={fitVars}>
      <article
        ref={cardRef}
        className={styles.card}
        style={{ opacity: f.cardOpacity, transform: `translateY(${f.cardY.toFixed(1)}px)` }}
      >
        <div className={cx(wrap.air, styles.stripe)} />
        <div className={styles.body}>
          <div className={styles.letterhead}>
            <BrandLogo width={105} height={14} alt="EduFurther" className={styles.logo} />
            <span className={cx(wrap.mono, styles.date)}>{view.dated}</span>
          </div>
          <h1 className={cx(wrap.mono, styles.label)}>{C.letterLabel}</h1>
          <div className={styles.paragraphs}>
            {view.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {/* The footer, pinned to the card's foot: short letters leave room above it. */}
          <div className={styles.footer}>
            <div className={styles.signoff}>
              <div>
                <p className={cx(wrap.ital, styles.gratitude)}>{C.withGratitude}</p>
                <p className={cx(wrap.head, styles.team)}>{C.signedBy}</p>
                <p className={cx(wrap.mono, styles.thanks)}>{view.thanks}</p>
              </div>
              <div className={styles.sealBox}>
                <svg className={styles.ring} viewBox="0 0 96 96" aria-hidden>
                  <circle cx="48" cy="48" r="45" className={styles.ringTrack} />
                  <circle
                    cx="48"
                    cy="48"
                    r="45"
                    pathLength={1}
                    className={styles.ringFill}
                    style={{ strokeDashoffset: (1 - ring).toFixed(3) }}
                  />
                </svg>
                {view.canSeal ? (
                  <button
                    type="button"
                    className={cx(styles.seal, wrap.focus)}
                    style={{ transform: sealTurn }}
                    aria-label={isSealed ? C.sealDone : C.sealAction}
                    aria-disabled={isSealed || undefined}
                    aria-busy={busy || undefined}
                    onPointerDown={start}
                    onPointerUp={stop}
                    onPointerLeave={stop}
                    onPointerCancel={stop}
                    onClick={press}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <WrapSeal year={view.year} size="sm" className={styles.sealArt} />
                  </button>
                ) : (
                  <span className={styles.seal} style={{ transform: sealTurn }} aria-hidden>
                    <WrapSeal year={view.year} size="sm" className={styles.sealArt} />
                  </span>
                )}
              </div>
            </div>
            {view.ps && (
              <p className={styles.ps}>
                <span className={styles.psMark}>{C.ps}</span> {view.ps}
              </p>
            )}
          </div>
        </div>
      </article>
      {view.canSeal && (
        <p
          className={styles.hint}
          style={{ opacity: f.hintOpacity }}
          aria-hidden={isSealed || undefined}
        >
          {C.sealHint}
        </p>
      )}
    </div>
  );
}
