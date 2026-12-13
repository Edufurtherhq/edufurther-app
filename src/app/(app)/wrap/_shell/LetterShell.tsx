'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { isWrapSceneKey as isSceneKey } from '@/lib/api/data/wrapsWire';
import { cx } from '@/lib/utils/cx';
import { useFocusTrap } from '@/lib/utils/useFocusTrap';
import { EVENT_CUES, cuesForCrossing, cuesOnEnter, sceneMusic } from '@/lib/wrap/sound';
import { wrap, wrapRootClassName } from '@/styles/wrap';
import type { LetterWrites, SceneEntry, SoundPort } from '../_engine/types';
import { LayoutSwitch } from './LayoutSwitch';
import { StoryFrame, type StoryFrameCopy, type StorySound } from './StoryFrame';
import { useWrapLayout } from './useWrapLayout';
import type { WrapLayout } from './wrapLayout';
import styles from './LetterShell.module.css';

/** The letter's frame words (stable: StoryFrame announces pages with it). */
const LETTER_FRAME_COPY: StoryFrameCopy = {
  page: C.page,
  prev: C.prev,
  next: C.next,
  sound: C.sound,
  pause: C.pause,
  play: C.play,
  close: C.close,
};

/** The letter's sound: the design's cue table, by PRD scene_key. */
const LETTER_SOUND: StorySound = {
  music: (key) => (isSceneKey(key) ? sceneMusic(key) : null),
  onEnter: (key) => (isSceneKey(key) ? cuesOnEnter(key) : []),
  crossing: (key, from, to, cue) => (isSceneKey(key) ? cuesForCrossing(key, from, to, cue) : []),
};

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
  /** The mentor chose Card or Wide (never called in a preview), for the event. */
  onLayoutChange?: (layout: WrapLayout) => void;
  /** A scene's quiz answer (minutes, rhythm, topics), for the state write. */
  onAnswer?: (key: string, answer: number | string) => void;
  /** Saves the letter (PNG). Absent: no download button (switch off). Resolves once saved. */
  onDownload?: () => Promise<void>;
  /**
   * The LinkedIn carousel, drawn in the letter's place when Share is pressed;
   * `back` returns to the letter where it was. Absent (no page to draw): no
   * Share button.
   */
  carousel?: (back: () => void) => ReactNode;
  /** The goals and seal writes. Absent: kept here only (Storybook, tests). */
  writes?: LetterWrites;
};

/**
 * The mentor letter as a modal dialog over Home (PRD 32 "Where it opens";
 * LetterV2.dc.html). The frame (scale to fit, ground, progress, sound,
 * pause, close, the toast) is StoryFrame's, shared with the Platform wrap;
 * this adds the dialog, the letter's sound script and its bottom bar.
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
  onLayoutChange,
  onAnswer,
  onDownload,
  carousel,
  writes,
}: LetterShellProps<L>) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Share swaps the carousel in; the letter stays mounted, paused, hidden.
  // Back (or Escape) puts it back as it was, with focus on Share again.
  const [sharing, setSharing] = useState(false);
  const shareRef = useRef<HTMLButtonElement>(null);
  const back = useCallback(() => setSharing(false), []);
  const wasSharing = useRef(false);
  useEffect(() => {
    if (wasSharing.current && !sharing) shareRef.current?.focus({ preventScroll: true });
    wasSharing.current = sharing;
  }, [sharing]);
  useFocusTrap(dialogRef, sharing ? back : onClose);
  const barAt = scenes.findIndex((s) => s.key === barFrom);
  const { layout, canSwitch, choose } = useWrapLayout(onLayoutChange);
  // The switch moves with the layout (top-left on the card, in Wide's bottom
  // bar), so the new one takes the focus the chosen button had.
  const refocusSwitch = useRef(false);
  const chooseLayout = useCallback(
    (next: WrapLayout) => {
      if (next !== layout) refocusSwitch.current = true;
      choose(next);
    },
    [layout, choose],
  );
  const claimSwitchFocus = useCallback(() => {
    const claim = refocusSwitch.current;
    refocusSwitch.current = false;
    return claim;
  }, []);

  const [busy, setBusy] = useState(false);
  const download = async (say: (text: string) => void) => {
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
        <div className={styles.letterLayer} hidden={sharing}>
          <StoryFrame
            story={letter}
            scenes={scenes}
            slideSeconds={slideSeconds}
            autoAdvance={autoAdvance}
            reduced={reduced}
            sound={sound}
            script={LETTER_SOUND}
            copy={LETTER_FRAME_COPY}
            focusHome={dialogRef}
            onClose={onClose}
            onSceneEnter={onSceneEnter}
            onAnswer={onAnswer}
            writes={writes}
            layout={layout}
            suspended={sharing}
            bottom={({ layout: at, index, mode, isLast, say }) => {
              const actions =
                barAt >= 0 && index >= barAt && mode !== 'wait' && (!!onDownload || !!carousel);
              // Wide: the Layout switch sits in the bar's middle column, so it
              // can never run into Download, Share or the arrows.
              const switchHere = at === 'wide' && canSwitch;
              if (!actions && !switchHere) return null;
              return (
                <div className={cx(styles.bottom, at === 'wide' && styles.bottomWide)}>
                  {actions && (
                    <div className={styles.actions}>
                      {onDownload && (
                        <button
                          type="button"
                          className={cx(styles.download, wrap.focus)}
                          // Wide: the label is drawn (OptionB), and names it.
                          aria-label={at === 'wide' ? undefined : C.download}
                          aria-busy={busy || undefined}
                          aria-disabled={busy || undefined}
                          onClick={() => void download(say)}
                        >
                          <Icon name="download" size={24} />
                          {at === 'wide' && C.download}
                        </button>
                      )}
                      {carousel && (
                        <button
                          ref={shareRef}
                          type="button"
                          className={cx(
                            styles.share,
                            wrap.focus,
                            sealed && isLast && styles.sharePrimary,
                          )}
                          onClick={() => {
                            sound.play(EVENT_CUES.tap);
                            setSharing(true);
                          }}
                        >
                          <Icon name="ios_share" size={22} />
                          {C.share}
                        </button>
                      )}
                    </div>
                  )}
                  {switchHere && (
                    <LayoutSwitch
                      layout={layout}
                      onChoose={chooseLayout}
                      claimFocus={claimSwitchFocus}
                      inBar
                      className={styles.barSwitch}
                    />
                  )}
                </div>
              );
            }}
          />
          {canSwitch && layout !== 'wide' && (
            <LayoutSwitch layout={layout} onChoose={chooseLayout} claimFocus={claimSwitchFocus} />
          )}
        </div>
        {sharing && carousel?.(back)}
      </div>
    </div>,
    document.body,
  );
}
