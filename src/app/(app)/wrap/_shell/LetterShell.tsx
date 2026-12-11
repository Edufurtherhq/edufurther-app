'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { Icon } from '@/components/atoms/Icon/Icon';
import { IconButton } from '@/components/atoms/IconButton/IconButton';
import { Snackbar } from '@/components/molecules/Snackbar/Snackbar';
import { useTimedToast } from '@/components/molecules/Snackbar/useTimedToast';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { isWrapSceneKey as isSceneKey } from '@/lib/api/data/pendingWraps';
import { cx } from '@/lib/utils/cx';
import { useFocusTrap } from '@/lib/utils/useFocusTrap';
import {
  EVENT_CUES,
  cuesForCrossing,
  cuesOnEnter,
  sceneMusic,
  type SceneCueState,
  type SoundAction,
} from '@/lib/wrap/sound';
import { wrapRootClassName } from '@/styles/wrap';
import { GROUND_TONE } from '../_engine/grounds';
import { wipeClip } from '../_engine/timeline';
import type { SceneControls, SceneEntry, SoundPort } from '../_engine/types';
import { usePlayer } from '../_engine/usePlayer';
import { useFit } from './useFit';
import styles from './LetterShell.module.css';

/** The bottom bar's toast lasts as the design's (2.6 s). */
const TOAST_MS = 2600;

export type LetterShellProps<L> = {
  letter: L;
  year: number;
  /** The scenes to play, already resolved from the design's registry, in the backend's order. */
  scenes: readonly SceneEntry<L>[];
  slideSeconds: number;
  autoAdvance: boolean;
  /** prefers-reduced-motion. */
  reduced: boolean;
  /** The bottom bar shows from this scene on (the design: after the envelope's intro, from Minutes). */
  barFrom: string;
  /** Sealed: Share becomes the main button on the final page. */
  sealed: boolean;
  sound: SoundPort;
  onClose: () => void;
  onSceneEnter?: (key: string, index: number) => void;
  /** Saves the letter (PNG). Absent: no download button (switch off). Resolves once saved. */
  onDownload?: () => Promise<void>;
  /** Opens the carousel. Absent: no share button. */
  onShare?: () => void;
};

/**
 * The mentor letter as a modal dialog over Home (PRD 32 "Where it opens";
 * LetterV2.dc.html frame and chrome). It owns the frame (scale to fit, ground,
 * progress, sound, pause, close, the bottom bar, the toast) and plays the
 * scenes it is given; it knows nothing about what a scene draws.
 *
 * The dialog behaviour is the app's own `useFocusTrap` (focus in, Tab kept
 * inside, Escape closes, scroll lock, focus back), as ModalShell. Not
 * ModalShell itself: the letter has no title row, card or sheet, only its own
 * drawn frame.
 */
export function LetterShell<L>({
  letter,
  year,
  scenes,
  slideSeconds,
  autoAdvance,
  reduced,
  barFrom,
  sealed,
  sound,
  onClose,
  onSceneEnter,
  onDownload,
  onShare,
}: LetterShellProps<L>) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, onClose);
  const fit = useFit();
  const [toast, setToast] = useTimedToast<{ text: string; stamp: number }>(TOAST_MS);
  const say = useCallback(
    (text: string) => setToast((t) => ({ text, stamp: (t?.stamp ?? 0) + 1 })),
    [setToast],
  );

  // Sound follows the scene: its music, its page turn, and the cues its
  // timeline crosses (lib/wrap/sound cueTimeline, from the design's table).
  const cueState = useRef<SceneCueState>({});
  const run = useCallback(
    (actions: SoundAction[]) => {
      for (const a of actions) {
        if (a.kind === 'cue') sound.play(a.cue, a.opts);
        else sound.music(true);
      }
    },
    [sound],
  );
  const enter = useCallback(
    (key: string, index: number) => {
      cueState.current = {};
      if (isSceneKey(key)) {
        const m = sceneMusic(key);
        sound.music(m.on);
        sound.intensity(m.intensity);
        if (index > 0) run(cuesOnEnter(key));
      }
      onSceneEnter?.(key, index);
    },
    [sound, run, onSceneEnter],
  );
  const player = usePlayer({ scenes, slideSeconds, autoAdvance, reduced, onEnter: enter });
  const { index, scene, t, mode } = player;
  const barAt = scenes.findIndex((s) => s.key === barFrom);

  // The cues the timeline crossed since the last frame. A restarted timeline
  // (an answer) starts again from 0, so nothing fires going backwards.
  const lastT = useRef({ index, t });
  useEffect(() => {
    const prev = lastT.current;
    lastT.current = { index, t };
    if (!scene || prev.index !== index || t <= prev.t || !isSceneKey(scene.key)) return;
    run(cuesForCrossing(scene.key, prev.t, t, cueState.current));
  }, [index, t, scene, run]);

  // Closing fades the music and lets the audio context sleep (once, on unmount).
  const release = useRef(sound.release);
  release.current = sound.release;
  useEffect(() => () => release.current(), []);

  const ctl: SceneControls = useMemo(
    () => ({
      setMode: player.setMode,
      next: player.next,
      goTo: player.goTo,
      cue: sound.play,
      cueState: (st: SceneCueState) => {
        cueState.current = st;
      },
      firstTap: sound.firstTap,
      toast: say,
    }),
    [player.setMode, player.next, player.goTo, sound, say],
  );

  // A tap anywhere also wakes sound (LetterV2 wake()).
  const turn = (dir: -1 | 1) => {
    if (!sound.on) sound.firstTap();
    if (dir < 0) player.prev();
    else player.next();
  };

  // Arrow keys turn pages, as the side buttons do; not while a control that
  // reads arrows (the minutes slider) has focus.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const el = e.target as HTMLElement;
    if (el.closest('input, textarea, select, [role="slider"]')) return;
    e.preventDefault();
    turn(e.key === 'ArrowLeft' ? -1 : 1);
  };

  const [busy, setBusy] = useState(false);
  const download = async () => {
    if (!onDownload || busy) return;
    sound.play(EVENT_CUES.tap);
    setBusy(true);
    try {
      await onDownload();
      say(C.saved);
    } catch {
      say(C.downloadFailed);
    } finally {
      setBusy(false);
    }
  };

  if (!scene) return null;
  const ground = scene.ground(t);
  const tone = GROUND_TONE[ground];
  const isLast = index === scenes.length - 1;
  const showBar = barAt >= 0 && index >= barAt && mode !== 'wait' && (!!onDownload || !!onShare);
  const stage = {
    '--letter-scale': fit.scale,
    '--stage-w': `${fit.w}px`,
    '--stage-h': `${fit.h}px`,
  } as CSSProperties;

  return createPortal(
    <div className={cx(styles.root, wrapRootClassName)}>
      <div className={styles.overlay} aria-hidden />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={C.dialog(year)}
        tabIndex={-1}
        className={styles.dialog}
        onKeyDown={onKeyDown}
      >
        <div className={styles.fit} style={stage}>
          <div className={cx(styles.stage, fit.arrows && styles.withArrows)}>
            {fit.arrows && (
              <IconButton
                variant="ring"
                icon="chevron_left"
                aria-label={C.prev}
                onClick={() => turn(-1)}
                disabled={index === 0}
              />
            )}
            <div className={styles.letter} data-ground={ground} data-tone={tone}>
              {/* Pointer shortcuts; keyboard users have the arrows, the arrow keys and the buttons. */}
              <div className={styles.tapPrev} aria-hidden onClick={() => turn(-1)} />
              <div className={styles.tapNext} aria-hidden onClick={() => turn(1)} />

              <div className={styles.scene} key={`${index}`}>
                {scene.render({ t, reduced, letter, ctl })}
              </div>

              {player.wipe && (
                <div
                  className={styles.wipe}
                  data-ground={player.wipe.ground}
                  style={{ clipPath: wipeClip(player.wipe.dir, player.wipe.e) }}
                  aria-hidden
                />
              )}

              <div
                className={styles.bars}
                role="img"
                aria-label={C.page(index + 1, scenes.length)}
              >
                {player.bars.map((fill, i) => (
                  <span key={i} className={styles.bar}>
                    <span className={styles.fill} style={{ width: `${(fill * 100).toFixed(1)}%` }} />
                  </span>
                ))}
              </div>

              <div className={styles.top}>
                <BrandLogo width={120} height={16} className={styles.logo} alt="EduFurther" />
                <div className={styles.controls}>
                  <IconButton
                    className={styles.ibtn}
                    glyph={22}
                    icon={sound.on ? 'volume_up' : 'volume_off'}
                    aria-label={sound.on ? C.soundOff : C.soundOn}
                    aria-pressed={sound.on}
                    onClick={sound.toggle}
                  />
                  <IconButton
                    className={styles.ibtn}
                    glyph={22}
                    icon={player.paused ? 'play_arrow' : 'pause'}
                    aria-label={player.paused ? C.play : C.pause}
                    onClick={() => {
                      sound.play(EVENT_CUES.tap);
                      player.togglePause();
                    }}
                  />
                  <IconButton
                    className={styles.ibtn}
                    glyph={22}
                    icon="close"
                    aria-label={C.close}
                    onClick={onClose}
                  />
                </div>
              </div>

              {showBar && (
                <div className={styles.bottom}>
                  {onDownload && (
                    <button
                      type="button"
                      className={styles.download}
                      aria-label={C.download}
                      aria-busy={busy || undefined}
                      onClick={download}
                    >
                      <Icon name="download" size={24} />
                    </button>
                  )}
                  {onShare && (
                    <button
                      type="button"
                      className={cx(styles.share, sealed && isLast && styles.sharePrimary)}
                      onClick={() => {
                        sound.play(EVENT_CUES.tap);
                        onShare();
                      }}
                    >
                      <Icon name="ios_share" size={22} />
                      {C.share}
                    </button>
                  )}
                </div>
              )}

              <div className={styles.toast}>
                <Snackbar inline message={toast?.text ?? null} stamp={toast?.stamp ?? 0} />
              </div>
            </div>
            {fit.arrows && (
              <IconButton
                variant="ring"
                icon="chevron_right"
                aria-label={C.next}
                onClick={() => turn(1)}
                disabled={isLast}
              />
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

