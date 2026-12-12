'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { Icon } from '@/components/atoms/Icon/Icon';
import { IconButton } from '@/components/atoms/IconButton/IconButton';
import { LiveRegion } from '@/components/atoms/LiveRegion/LiveRegion';
import { Snackbar } from '@/components/molecules/Snackbar/Snackbar';
import { useTimedToast } from '@/components/molecules/Snackbar/useTimedToast';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { isWrapSceneKey as isSceneKey } from '@/lib/api/data/wrapsWire';
import { cx } from '@/lib/utils/cx';
import { useFocusTrap } from '@/lib/utils/useFocusTrap';
import { useLatest } from '@/lib/utils/useLatest';
import {
  EVENT_CUES,
  cuesForCrossing,
  cuesOnEnter,
  sceneMusic,
  type SoundAction,
} from '@/lib/wrap/sound';
import { wrap, wrapRootClassName } from '@/styles/wrap';
import { GROUND_TONE } from '../_engine/grounds';
import { wipeClip } from '../_engine/timeline';
import {
  LOCAL_WRITES,
  type LetterWrites,
  type SceneControls,
  type SceneEntry,
  type SoundPort,
} from '../_engine/types';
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
  /** A scene's quiz answer (minutes, rhythm, topics), for the state write. */
  onAnswer?: (key: string, answer: number | string) => void;
  /** Saves the letter (PNG). Absent: no download button (switch off). Resolves once saved. */
  onDownload?: () => Promise<void>;
  /** Opens the carousel. Absent: no share button. */
  onShare?: () => void;
  /** The goals and seal writes. Absent: kept here only (Storybook, tests). */
  writes?: LetterWrites;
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
  onAnswer,
  onDownload,
  onShare,
  writes = LOCAL_WRITES,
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
  const { view, player } = usePlayer(scenes, {
    slideSeconds,
    autoAdvance,
    reduced,
    onEnter: enter,
  });
  const { index, t, mode } = view;
  const scene = scenes[index];
  const barAt = scenes.findIndex((s) => s.key === barFrom);

  // The cues the timeline crossed since the last frame. A restarted timeline
  // (an answer) starts again from 0, so nothing fires going backwards.
  const lastT = useRef({ index, t });
  useEffect(() => {
    const prev = lastT.current;
    lastT.current = { index, t };
    if (!scene || prev.index !== index || t <= prev.t || !isSceneKey(scene.key)) return;
    run(cuesForCrossing(scene.key, prev.t, t, player.getCue()));
  }, [index, t, scene, run, player]);

  // Closing fades the music and lets the audio context sleep (once, on unmount).
  const release = useLatest(sound.release);
  useEffect(() => () => release.current(), [release]);

  // The answer goes with the scene on screen when it is given, and is kept
  // for this playback so going back to the quiz shows it again.
  // (A stable Map, held once; read only in handlers and a scene's first render.)
  const [answers] = useState(() => new Map<string, number | string>());
  const answerTo = useLatest((a: number | string, send: boolean) => {
    if (!scene) return;
    answers.set(scene.key, a);
    if (send) onAnswer?.(scene.key, a);
  });
  const ctl: SceneControls = useMemo(
    () => ({
      setMode: player.setMode,
      next: player.next,
      goTo: player.goTo,
      cue: sound.play,
      cueState: player.setCue,
      firstTap: sound.firstTap,
      toast: say,
      saveGoals: writes.saveGoals,
      seal: writes.seal,
      answer: (a, opts) => answerTo.current(a, opts?.send ?? true),
      answered: (key) => answers.get(key),
    }),
    [player, sound, say, writes, answerTo, answers],
  );

  // A tap anywhere also wakes sound (LetterV2 wake()).
  const turn = (dir: -1 | 1) => {
    if (!sound.on) sound.firstTap();
    if (dir < 0) player.prev();
    else player.next();
  };

  // Arrow keys turn pages, as the side buttons do; not while a control that
  // reads arrows (the minutes slider) has focus. On the document, not the
  // dialog: a scene's own control that turns the page unmounts with it, and
  // focus would otherwise land outside and leave the keys dead.
  const turnLatest = useLatest(turn);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('input, textarea, select, [role="slider"]')) return;
      e.preventDefault();
      turnLatest.current(e.key === 'ArrowLeft' ? -1 : 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [turnLatest]);

  // Focus never falls out of the letter: a control that removes itself (Open
  // my envelope, a quiz answer, Set my goals) would leave it on <body>, and
  // browsers don't reliably fire focusout for a removed element. So: after
  // any removal inside the letter, if focus is on <body>, take it back.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const watch = new MutationObserver((records) => {
      if (!records.some((r) => r.removedNodes.length > 0)) return;
      const at = document.activeElement;
      if (!at || at === document.body) d.focus({ preventScroll: true });
    });
    watch.observe(d, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, []);

  // A page turn: say so, and if focus fell out with the old page, bring it back.
  const [pageNote, setPageNote] = useState<{ text: string; id: number } | null>(null);
  const shownIndex = useRef(index);
  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    setPageNote((n) => ({ text: C.page(index + 1, scenes.length), id: (n?.id ?? 0) + 1 }));
    const d = dialogRef.current;
    if (d && !d.contains(document.activeElement)) d.focus({ preventScroll: true });
  }, [index, scenes.length]);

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
      >
        <LiveRegion message={pageNote} />
        <div className={styles.fit} style={stage}>
          <div className={cx(styles.stage, fit.arrows && styles.withArrows)}>
            {/* On phones the side arrows aren't drawn, but stay for keyboard and
                screen-reader users: shown at the letter's edge on focus. */}
            <IconButton
              variant="ring"
              icon="chevron_left"
              aria-label={C.prev}
              className={cx(!fit.arrows && styles.edgeNav, !fit.arrows && styles.edgePrev)}
              onClick={() => turn(-1)}
              disabled={index === 0}
            />
            <div className={cx(styles.letter, styles.ground)} data-ground={ground} data-tone={tone}>
              {/* Pointer shortcuts; keyboard users have the arrows, the arrow keys and the buttons. */}
              <div className={styles.tapPrev} aria-hidden onClick={() => turn(-1)} />
              <div className={styles.tapNext} aria-hidden onClick={() => turn(1)} />

              <div className={styles.scene} key={`${index}`}>
                {scene.render({ t, reduced, letter, ctl })}
              </div>

              {view.wipe && (
                <div
                  className={cx(styles.wipe, styles.ground)}
                  data-ground={view.wipe.ground}
                  style={{ clipPath: wipeClip(view.wipe.dir, view.wipe.e) }}
                  aria-hidden
                />
              )}

              <div className={styles.bars} role="img" aria-label={C.page(index + 1, scenes.length)}>
                {view.bars.map((fill, i) => (
                  <span key={i} className={styles.bar}>
                    <span
                      className={styles.fill}
                      style={{ width: `${(fill * 100).toFixed(1)}%` }}
                    />
                  </span>
                ))}
              </div>

              <div className={styles.top}>
                <BrandLogo width={120} height={16} className={styles.logo} alt="EduFurther" />
                <div className={styles.controls}>
                  <IconButton
                    className={cx(styles.ibtn, wrap.focus)}
                    glyph={22}
                    icon={sound.on ? 'volume_up' : 'volume_off'}
                    aria-label={C.sound}
                    aria-pressed={sound.on}
                    onClick={sound.toggle}
                  />
                  <IconButton
                    className={cx(styles.ibtn, wrap.focus)}
                    glyph={22}
                    icon={view.paused ? 'play_arrow' : 'pause'}
                    aria-label={view.paused ? C.play : C.pause}
                    onClick={() => {
                      sound.play(EVENT_CUES.tap);
                      player.togglePause();
                    }}
                  />
                  <IconButton
                    className={cx(styles.ibtn, wrap.focus)}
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
                      className={cx(styles.download, wrap.focus)}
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
                      className={cx(
                        styles.share,
                        wrap.focus,
                        sealed && isLast && styles.sharePrimary,
                      )}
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
            <IconButton
              variant="ring"
              icon="chevron_right"
              aria-label={C.next}
              className={cx(!fit.arrows && styles.edgeNav, !fit.arrows && styles.edgeNext)}
              onClick={() => turn(1)}
              disabled={isLast}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
