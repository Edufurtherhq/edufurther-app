'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { IconButton } from '@/components/atoms/IconButton/IconButton';
import { LiveRegion } from '@/components/atoms/LiveRegion/LiveRegion';
import { Snackbar } from '@/components/molecules/Snackbar/Snackbar';
import { useTimedToast } from '@/components/molecules/Snackbar/useTimedToast';
import { cx } from '@/lib/utils/cx';
import { useLatest } from '@/lib/utils/useLatest';
import { EVENT_CUES, type SceneCueState, type SoundAction } from '@/lib/wrap/sound';
import { wrap } from '@/styles/wrap';
import { GROUND_TONE } from '../_engine/grounds';
import type { SceneMode } from '../_engine/timeline';
import { wipeClip } from '../_engine/timeline';
import {
  LOCAL_WRITES,
  type LetterWrites,
  type SceneControls,
  type SceneEntry,
  type SoundPort,
} from '../_engine/types';
import { usePlayer } from '../_engine/usePlayer';
import { LETTER, PLATFORM_CANVAS, STAGE, WIDE_SCENE, fitWide } from './fit';
import { useFit, useViewport } from './useFit';
import type { WrapLayout } from './wrapLayout';
import styles from './StoryFrame.module.css';

/** The toast lasts as the design's (2.6 s). */
const TOAST_MS = 2600;

/** The frame's own words: each story names its pages, arrows and Close. */
export type StoryFrameCopy = {
  page: (n: number, of: number) => string;
  prev: string;
  next: string;
  sound: string;
  pause: string;
  play: string;
  close: string;
};

/** The design's beat between turning sound on and replaying the scene's sound. */
const SOUND_ON_REPLAY_MS = 80;

/**
 * A story's sound script: the music and the cues each scene plays (the
 * letter's from its design's cue table). Absent: no scene sounds, only the
 * frame's own taps.
 */
export type StorySound = {
  music: (key: string) => { on: boolean; intensity: 0 | 1 } | null;
  onEnter: (key: string) => SoundAction[];
  crossing: (key: string, from: number, to: number, cue: SceneCueState) => SoundAction[];
  /** Sounds when the speaker turns on mid-scene (the closed envelope's arrival). */
  onSoundOn?: (key: string, cue: SceneCueState) => SoundAction[];
};

/**
 * Whose chrome the frame wears. `letter` (LetterV2.dc.html): the 390×780
 * phone with sound, pause and Close top right and arrows beside it on wide
 * screens. `platform` (PlatformWrap.dc.html): the 540×960 canvas, its label
 * top right ("2026 Wrapped"), Replay and Pause bottom right, no sound and no
 * Close (it is a page; Back leaves it), arrows only on focus (in Wide, the
 * controls sit by the label and the arrows bottom right). Its `share`
 * (the in-app page only) adds a Share button before Replay; it says how the
 * share went with the frame's toast.
 */
export type StoryChrome =
  | { kind: 'letter' }
  | {
      kind: 'platform';
      label: string;
      replay: string;
      share?: { label: string; onShare: (say: (text: string) => void) => void };
    };

const LETTER_CHROME: StoryChrome = { kind: 'letter' };

/** What a story's bottom bar is drawn with: where the story is, and the toast. */
export type StoryBottomArgs = {
  /** The page's layout: the bar is drawn for it. */
  layout: WrapLayout;
  index: number;
  key: string;
  mode: SceneMode;
  isLast: boolean;
  say: (text: string) => void;
  /** This playback's quiz answers, so a page drawn again shows what was answered. */
  answered: SceneControls['answered'];
};

export type StoryFrameProps<L> = {
  story: L;
  /** The scenes to play, already resolved from the design's registry. */
  scenes: readonly SceneEntry<L>[];
  slideSeconds: number;
  autoAdvance: boolean;
  /** prefers-reduced-motion. */
  reduced: boolean;
  sound: SoundPort;
  script?: StorySound;
  copy: StoryFrameCopy;
  /** Where focus goes back to when a control that had it goes away (the dialog, the page). */
  focusHome: RefObject<HTMLElement | null>;
  /** The letter's Close (the platform chrome has none). */
  onClose?: () => void;
  chrome?: StoryChrome;
  onSceneEnter?: (key: string, index: number) => void;
  /** A scene's quiz answer, with the key of the scene on screen. */
  onAnswer?: (key: string, answer: number | string, correct?: boolean) => void;
  /** The story's own bottom bar (the letter: Download / Share), or nothing. */
  bottom?: (args: StoryBottomArgs) => ReactNode;
  /** The story's writes (the letter's goals and seal). Absent: kept here only. */
  writes?: LetterWrites;
  /**
   * `wide`: the story fills the window (OptionB.dc.html): chrome along the
   * top and bottom, a scene with a wide arrangement on its two-column canvas,
   * any other centred as its card drawing (wrapLayout.ts). The Platform
   * chrome's controls join its label top right, as the letter's are.
   */
  layout?: WrapLayout;
  /**
   * Something else is on screen in its place (the letter's carousel): the
   * player pauses, the music stops and the arrow keys are left alone. Back,
   * it plays on from the same moment, as it was (a reader's own pause stays).
   */
  suspended?: boolean;
};

/**
 * The wrap's story frame, shared by the mentor letter (LetterV2.dc.html) and
 * the Platform wrap (PlatformWrap.dc.html): scale to fit, the ground, the tap
 * zones, the wipe, the progress bars, the logo, the chrome's controls (see
 * StoryChrome), the side arrows, the toast and the page announcement. It plays the scenes it is
 * given and knows nothing about what a scene draws, nor where it is shown
 * (a dialog over Home, or a page of its own: the caller's wrapper).
 */
export function StoryFrame<L>({
  story,
  scenes,
  slideSeconds,
  autoAdvance,
  reduced,
  sound,
  script,
  copy,
  focusHome,
  onClose,
  onSceneEnter,
  onAnswer,
  bottom,
  writes = LOCAL_WRITES,
  chrome = LETTER_CHROME,
  layout = 'card',
  suspended = false,
}: StoryFrameProps<L>) {
  const platform = chrome.kind === 'platform' ? chrome : null;
  const wide = layout === 'wide';
  const fit = useFit(platform ? PLATFORM_CANVAS : LETTER, platform ? null : STAGE);
  const viewport = useViewport();
  const [toast, setToast] = useTimedToast<{ text: string; stamp: number }>(TOAST_MS);
  const say = useCallback(
    (text: string) => setToast((t) => ({ text, stamp: (t?.stamp ?? 0) + 1 })),
    [setToast],
  );

  // Sound follows the scene: its music, its page turn, and the cues its
  // timeline crosses (the story's script).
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
      const m = script?.music(key);
      if (m) {
        sound.music(m.on);
        sound.intensity(m.intensity);
        if (index > 0) run(script!.onEnter(key));
      }
      onSceneEnter?.(key, index);
    },
    [sound, run, script, onSceneEnter],
  );
  const { view, player } = usePlayer(scenes, {
    slideSeconds,
    autoAdvance,
    reduced,
    onEnter: enter,
  });
  const { index, t, mode, dwell } = view;
  const scene = scenes[index];

  // The cues the timeline crossed since the last frame. A restarted timeline
  // (an answer) starts again from 0, so nothing fires going backwards.
  const lastT = useRef({ index, t });
  useEffect(() => {
    const prev = lastT.current;
    lastT.current = { index, t };
    if (!scene || !script || prev.index !== index || t <= prev.t) return;
    run(script.crossing(scene.key, prev.t, t, player.getCue()));
  }, [index, t, scene, script, run, player]);

  // Suspended: hold the player and the music; back, restore them as they were.
  const now = useLatest({ paused: view.paused, key: scene?.key ?? null });
  const held = useRef<{ paused: boolean; key: string | null } | null>(null);
  useEffect(() => {
    if (suspended) {
      if (held.current) return;
      held.current = now.current;
      if (!now.current.paused) player.togglePause();
      sound.music(false);
      return;
    }
    const h = held.current;
    if (!h) return;
    held.current = null;
    if (!h.paused) player.togglePause();
    const m = h.key ? script?.music(h.key) : null;
    if (m) {
      sound.music(m.on);
      sound.intensity(m.intensity);
    }
  }, [suspended, now, player, sound, script]);

  // Closing fades the music and lets the audio context sleep (once, on unmount).
  const release = useLatest(sound.release);
  useEffect(() => () => release.current(), [release]);

  // The speaker turned on while a scene still waits (the closed envelope):
  // replay its sound a beat later, once the context is up (design toggleSound).
  const soundOnTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(soundOnTimer.current), []);
  const toggleSound = () => {
    const turningOn = !sound.on;
    sound.toggle();
    if (!turningOn || !scene || !script?.onSoundOn) return;
    const actions = script.onSoundOn(scene.key, player.getCue());
    if (!actions.length) return;
    clearTimeout(soundOnTimer.current);
    soundOnTimer.current = setTimeout(() => run(actions), SOUND_ON_REPLAY_MS);
  };

  // The answer goes with the scene on screen when it is given, and is kept
  // for this playback so going back to the quiz shows it again.
  // (A stable Map, held once; read only in handlers and a scene's first render.)
  const [answers] = useState(() => new Map<string, number | string>());
  const answerTo = useLatest((a: number | string, send: boolean, correct?: boolean) => {
    if (!scene) return;
    answers.set(scene.key, a);
    if (send) onAnswer?.(scene.key, a, correct);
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
      answer: (a, opts) => answerTo.current(a, opts?.send ?? true, opts?.correct),
      answered: (key) => answers.get(key),
    }),
    [player, sound, say, writes, answerTo, answers],
  );

  // The furthest page reached: a gate counts as opened once the story has passed it.
  const [reached, setReached] = useState(index);
  if (index > reached) setReached(index);
  const gated = !!scene?.gate && mode === 'wait' && reached <= index;

  // A tap anywhere also wakes sound (LetterV2 wake()).
  const turn = (dir: -1 | 1) => {
    if (gated) return;
    if (!sound.on) sound.firstTap();
    if (dir < 0) player.prev();
    else player.next();
  };

  // Arrow keys turn pages, as the side buttons do; not while a control that
  // reads arrows (the minutes slider) has focus. On the document: a scene's
  // own control that turns the page unmounts with it, and focus would
  // otherwise land outside and leave the keys dead.
  const turnLatest = useLatest(turn);
  const suspendedLatest = useLatest(suspended);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (suspendedLatest.current) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('input, textarea, select, [role="slider"]')) return;
      e.preventDefault();
      turnLatest.current(e.key === 'ArrowLeft' ? -1 : 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [turnLatest, suspendedLatest]);

  // Focus never falls out of the story: a control that removes itself (Open
  // my envelope, a quiz answer) would leave it on <body>, and browsers don't
  // reliably fire focusout for a removed element. So: after any removal
  // inside, if focus is on <body>, take it back.
  useEffect(() => {
    const d = focusHome.current;
    if (!d) return;
    const watch = new MutationObserver((records) => {
      if (!records.some((r) => r.removedNodes.length > 0)) return;
      const at = document.activeElement;
      if (!at || at === document.body) d.focus({ preventScroll: true });
    });
    watch.observe(d, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [focusHome]);

  // A page turn: say so, and if focus fell out with the old page, bring it back.
  const [pageNote, setPageNote] = useState<{ text: string; id: number } | null>(null);
  const shownIndex = useRef(index);
  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    setPageNote((n) => ({ text: copy.page(index + 1, scenes.length), id: (n?.id ?? 0) + 1 }));
    const d = focusHome.current;
    if (d && !d.contains(document.activeElement)) d.focus({ preventScroll: true });
  }, [index, scenes.length, copy, focusHome]);

  if (!scene) return null;
  const pause = (
    <IconButton
      className={cx(styles.ibtn, platform && styles.ctl, wrap.focus)}
      glyph={22}
      icon={view.paused ? 'play_arrow' : 'pause'}
      aria-label={view.paused ? copy.play : copy.pause}
      onClick={() => {
        sound.play(EVENT_CUES.tap);
        player.togglePause();
      }}
    />
  );
  // The Platform chrome's own controls: bottom right on the card, beside its
  // label top right in Wide (where the page arrows take the bottom right).
  const platformControls = platform && (
    <>
      {platform.share && (
        <IconButton
          className={cx(styles.ibtn, styles.ctl, wrap.focus)}
          glyph={22}
          icon="ios_share"
          aria-label={platform.share.label}
          onClick={() => {
            sound.play(EVENT_CUES.tap);
            platform.share?.onShare(say);
          }}
        />
      )}
      <IconButton
        className={cx(styles.ibtn, styles.ctl, wrap.focus)}
        glyph={22}
        icon="replay"
        aria-label={platform.replay}
        onClick={() => {
          sound.play(EVENT_CUES.tap);
          player.replay();
        }}
      />
      {pause}
    </>
  );
  const ground = scene.ground(t);
  const tone = GROUND_TONE[ground];
  const isLast = index === scenes.length - 1;
  const stage = {
    '--letter-scale': fit.scale,
    '--canvas-w': `${platform ? PLATFORM_CANVAS.w : LETTER.w}px`,
    '--canvas-h': `${platform ? PLATFORM_CANVAS.h : LETTER.h}px`,
    '--stage-w': `${fit.w}px`,
    '--stage-h': `${fit.h}px`,
  } as CSSProperties;

  // Wide: the scene's drawing (two columns if it has them, else its card
  // page) scaled into the band between the chrome.
  const drawing = scene.wide ? WIDE_SCENE : platform ? PLATFORM_CANVAS : LETTER;
  const wf = fitWide(viewport.w, viewport.h, drawing);
  const wideVars = {
    '--wide-pad': `${wf.padX}px`,
    '--wide-top': `${wf.top}px`,
    '--wide-bottom': `${wf.bottom}px`,
  } as CSSProperties;

  // Wide: round buttons bottom right. The card: either side of the letter,
  // or on phones not drawn, but there for keyboard and screen-reader users
  // (shown at the frame's edge on focus).
  const edge = !wide && !fit.arrows;
  const prevButton = (
    <IconButton
      variant={wide ? 'quiet' : 'ring'}
      glyph={wide ? 24 : undefined}
      icon="chevron_left"
      aria-label={copy.prev}
      className={cx(
        wide && styles.round,
        wide && wrap.focus,
        edge && styles.edgeNav,
        edge && styles.edgePrev,
        gated && styles.gated,
      )}
      onClick={() => turn(-1)}
      disabled={index === 0 || gated}
      aria-hidden={gated || undefined}
    />
  );
  const nextButton = (
    <IconButton
      variant={wide ? 'quiet' : 'ring'}
      glyph={wide ? 24 : undefined}
      icon="chevron_right"
      aria-label={copy.next}
      className={cx(
        wide && styles.round,
        wide && wrap.focus,
        edge && styles.edgeNav,
        edge && styles.edgeNext,
        gated && styles.gated,
      )}
      onClick={() => turn(1)}
      disabled={isLast || gated}
      aria-hidden={gated || undefined}
    />
  );

  const sceneLayer = (
    <div className={styles.scene} key={`${index}`}>
      {scene.render({ t, reduced, dwell, letter: story, ctl })}
    </div>
  );

  const letter = (
    <div
      className={cx(styles.letter, styles.ground)}
      data-ground={ground}
      data-tone={tone}
      data-chrome={chrome.kind}
      data-layout={wide ? 'wide' : undefined}
    >
      {/* Pointer shortcuts; keyboard users have the arrows, the arrow keys and the buttons. */}
      <div className={styles.tapPrev} aria-hidden onClick={() => turn(-1)} />
      <div className={styles.tapNext} aria-hidden onClick={() => turn(1)} />

      {wide ? (
        <div className={styles.wideStage}>
          <div
            className={styles.canvas}
            style={{
              width: `${drawing.w}px`,
              height: `${drawing.h}px`,
              transform: `translate(-50%, -50%) scale(${wf.scale.toFixed(4)})`,
            }}
          >
            {sceneLayer}
          </div>
        </div>
      ) : (
        sceneLayer
      )}

      {view.wipe && (
        <div
          className={cx(styles.wipe, styles.ground)}
          data-ground={view.wipe.ground}
          style={{ clipPath: wipeClip(view.wipe.dir, view.wipe.e) }}
          aria-hidden
        />
      )}

      <div className={styles.bars} role="img" aria-label={copy.page(index + 1, scenes.length)}>
        {view.bars.map((fill, i) => (
          <span key={i} className={styles.bar}>
            <span className={styles.fill} style={{ width: `${(fill * 100).toFixed(1)}%` }} />
          </span>
        ))}
      </div>

      <div className={styles.top}>
        <BrandLogo width={120} height={16} className={styles.logo} alt="EduFurther" />
        {platform && wide ? (
          <div className={styles.controls}>
            <span className={cx(wrap.mono, styles.label)}>{platform.label}</span>
            {platformControls}
          </div>
        ) : platform ? (
          <span className={cx(wrap.mono, styles.label)}>{platform.label}</span>
        ) : (
          <div className={styles.controls}>
            <IconButton
              className={cx(styles.ibtn, wrap.focus)}
              glyph={22}
              icon={sound.on ? 'volume_up' : 'volume_off'}
              aria-label={copy.sound}
              aria-pressed={sound.on}
              onClick={toggleSound}
            />
            {pause}
            <IconButton
              className={cx(styles.ibtn, wrap.focus)}
              glyph={22}
              icon="close"
              aria-label={copy.close}
              onClick={onClose}
            />
          </div>
        )}
      </div>

      {platform && !wide && <div className={styles.corner}>{platformControls}</div>}

      {bottom?.({
        layout: wide ? 'wide' : 'card',
        index,
        key: scene.key,
        mode,
        isLast,
        say,
        answered: ctl.answered,
      })}

      {wide && (
        <div className={styles.nav}>
          {prevButton}
          {nextButton}
        </div>
      )}

      <div className={styles.toast}>
        <Snackbar inline message={toast?.text ?? null} stamp={toast?.stamp ?? 0} />
      </div>
    </div>
  );

  return (
    <>
      <LiveRegion message={pageNote} />
      {wide ? (
        <div className={styles.wideFit} style={wideVars}>
          {letter}
        </div>
      ) : (
        <div className={styles.fit} style={stage}>
          <div className={cx(styles.stage, fit.arrows && styles.withArrows)}>
            {prevButton}
            {letter}
            {nextButton}
          </div>
        </div>
      )}
    </>
  );
}
