'use client';

import { useRef, useState } from 'react';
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
  onAnswer,
  onDownload,
  onShare,
  writes,
}: LetterShellProps<L>) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, onClose);
  const barAt = scenes.findIndex((s) => s.key === barFrom);
  const { layout, canSwitch, choose } = useWrapLayout();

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
          bottom={({ layout: at, index, mode, isLast, say }) =>
            barAt >= 0 &&
            index >= barAt &&
            mode !== 'wait' &&
            (!!onDownload || !!onShare) && (
              <div className={cx(styles.bottom, at === 'wide' && styles.bottomWide)}>
                {onDownload && (
                  <button
                    type="button"
                    className={cx(styles.download, wrap.focus)}
                    // Wide: the label is drawn (OptionB), and names it.
                    aria-label={at === 'wide' ? undefined : C.download}
                    aria-busy={busy || undefined}
                    onClick={() => void download(say)}
                  >
                    <Icon name="download" size={24} />
                    {at === 'wide' && C.download}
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
            )
          }
        />
        {canSwitch && <LayoutSwitch layout={layout} onChoose={choose} />}
      </div>
    </div>,
    document.body,
  );
}
