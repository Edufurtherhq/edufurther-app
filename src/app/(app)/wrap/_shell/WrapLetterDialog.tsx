'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ApiError } from '@/lib/api/data/errors';
import {
  usePatchWrapState,
  usePutWrapGoals,
  useSealWrapLetter,
  useWrapLetter,
  useWrapsCurrent,
  type WrapEdition,
} from '@/lib/api/data/wraps';
import { isWrapSceneKey } from '@/lib/api/data/wrapsWire';
import type { WrapEntry } from '@/lib/analytics/events';
import { track } from '@/lib/analytics/track';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { AIRMAIL_PACK, useWrapSound } from '@/lib/wrap/sound';
import { useLatest } from '@/lib/utils/useLatest';
import { useMediaQuery } from '@/lib/utils/useMediaQuery';
import { REDUCED_MOTION_QUERY } from '@/lib/utils/reducedMotion';
import { useWrapFontsReady } from '@/styles/wrap';
import type { LetterWrites, MountOffscreen, WriteOutcome } from '../_engine/types';
import { usePageShare } from '../_capture/usePageShare';
import { CarouselView } from '../_carousel/2026/CarouselView';
import { carouselFor } from '../_carousel';
import { resolvePages } from '../_carousel/types';
import { designFor, resolveScenes } from '../_scenes';
import { LetterShell } from './LetterShell';
import { LetterStatus } from './LetterStatus';
import type { WrapLayout } from './wrapLayout';

export type WrapLetterDialogProps = {
  userId: string;
  /** The letter's year, from ?wrap=2026. */
  year: number;
  /** How they got here, for wrap_entry_viewed. */
  entry: WrapEntry;
  onClose: () => void;
};

const NO_PAGES: ReadonlySet<string> = new Set();

/** This mentor's letter edition for the year, if they have one. */
export function letterEdition(editions: readonly WrapEdition[] | null, year: number) {
  return (
    editions?.find((e) => e.kind === 'mentor_letter' && e.year === year && e.hasLetter) ?? null
  );
}

/**
 * A write's answer, as a scene needs it: 409 (the letter is sealed, the goals
 * are fixed), 422 (outside the limits), 404 (the switch is off), else failed.
 */
export function writeOutcome(e: unknown): WriteOutcome {
  if (!(e instanceof ApiError)) return 'failed';
  if (e.status === 409) return 'sealed';
  if (e.status === 422) return 'invalid';
  if (e.status === 404) return 'off';
  return 'failed';
}

/**
 * The year-end letter over Home (PRD 32). It reads the edition from
 * /wraps/current and the letter from /wraps/{key}/me, and renders the four
 * states: loading and failed in the letter's own dialog; no letter (switch
 * off, not in the audience, an unknown year) closes quietly, as if the link
 * had never had ?wrap; the letter itself through the 2026 design's scenes.
 *
 * Every write goes through the wraps hooks, which send nothing in a preview
 * (owner rule); track() is already off in a preview.
 */
export function WrapLetterDialog({ userId, year, entry, onClose }: WrapLetterDialogProps) {
  const current = useWrapsCurrent(userId);
  const edition = letterEdition(current.data, year);
  const letter = useWrapLetter(edition?.key ?? null, userId);
  const patch = usePatchWrapState(edition?.key ?? '');
  const putGoals = usePutWrapGoals(edition?.key ?? '');
  const sealLetter = useSealWrapLetter(edition?.key ?? '');
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const sound = useWrapSound();
  // Opens once its faces are in (or 2.5 s): no reflow in front of the reader.
  const fontsReady = useWrapFontsReady();

  // The sound pack: files where it has them, the synth for the rest.
  const { loadPack } = sound;
  useEffect(() => loadPack(AIRMAIL_PACK), [loadPack]);

  const design = letter.data ? designFor(letter.data.edition.designVersion) : null;
  const scenes = useMemo(
    () => (letter.data && design ? resolveScenes(design.registry, letter.data.scenes) : []),
    [letter.data, design],
  );

  // The carousel's pages this letter can draw: none, no Share button.
  const pages = useMemo(() => {
    const registry = letter.data ? carouselFor(letter.data.edition.designVersion) : null;
    return letter.data && registry
      ? resolvePages(registry, letter.data.carouselPages, letter.data)
      : [];
  }, [letter.data]);

  // Nothing to show: close, so Home is as it was.
  const settledEmpty =
    (!current.isLoading && !current.error && current.data !== null && !edition) ||
    letter.none ||
    (letter.data !== null && scenes.length === 0);
  const closeRef = useLatest(onClose);
  useEffect(() => {
    if (settledEmpty) closeRef.current();
  }, [settledEmpty, closeRef]);

  // Opened: once per mount, when the letter is there.
  const editionKey = letter.data?.edition.key ?? null;
  useEffect(() => {
    if (!editionKey) return;
    track('wrap_letter_opened', { edition: editionKey });
    // The banner reports its own view (PR 8); a link from outside Home is seen here.
    if (entry !== 'banner') track('wrap_entry_viewed', { edition: editionKey, entry });
  }, [editionKey, entry]);

  const { mutate } = patch;
  // The furthest page reached this visit: going back sends nothing.
  const furthest = useRef(-1);
  const onSceneEnter = useCallback(
    (key: string, index: number) => {
      if (!editionKey) return;
      track('wrap_scene_viewed', { edition: editionKey, scene_key: key, position: index + 1 });
      if (index <= furthest.current) return;
      furthest.current = index;
      // The place, for the metrics ("last scene reached"); the first call also
      // sets first_opened_at. A failed save is not the mentor's problem.
      if (isWrapSceneKey(key)) mutate({ lastSceneKey: key }, { onError: () => {} });
    },
    [editionKey, mutate],
  );

  // The goals and the seal, for the scenes: each answers with its outcome.
  const saveGoalsAsync = putGoals.mutateAsync;
  const sealAsync = sealLetter.mutateAsync;
  const writes = useMemo<LetterWrites>(
    () => ({
      saveGoals: (goals) =>
        saveGoalsAsync(goals).then(
          () => 'ok' as const,
          (e: unknown) => writeOutcome(e),
        ),
      seal: () =>
        sealAsync().then(
          () => 'ok' as const,
          (e: unknown) => writeOutcome(e),
        ),
    }),
    [saveGoalsAsync, sealAsync],
  );

  // The final page as a PNG, drawn here in the browser (loaded on first use):
  // the scene is drawn off screen, in this tree, while it is captured.
  const [offscreen, setOffscreen] = useState<ReactNode>(null);
  const mount: MountOffscreen = useCallback((node) => {
    setOffscreen(node);
    return () => setOffscreen(null);
  }, []);
  const letterRef = useLatest(letter.data);
  const saveLetter = design?.saveLetter;
  const canDownload = !!letter.data?.edition.flags.letterDownload && !!saveLetter;
  const onDownload = useCallback(async () => {
    const l = letterRef.current;
    if (!l || !saveLetter) return;
    await saveLetter(l, mount);
    track('wrap_letter_downloaded', { edition: l.edition.key });
  }, [letterRef, saveLetter, mount]);

  // A page's own Share and Download (drawn off screen too, on the tap).
  const pageShare = usePageShare(letter.data, scenes, design?.sharePages ?? NO_PAGES, mount);

  // Card or Wide, chosen on a large screen (useWrapLayout skips a preview).
  const onLayoutChange = useCallback(
    (layout: WrapLayout) => {
      if (editionKey) track('wrap_layout_changed', { edition: editionKey, layout });
    },
    [editionKey],
  );

  // A quiz answer, for metrics only: a failed save is not the mentor's problem.
  // Counted too (wrap_quiz_answered); track() and the write are both off in a preview.
  const onAnswer = useCallback(
    (key: string, answer: number | string, correct?: boolean) => {
      if (!isWrapSceneKey(key)) return;
      mutate({ quizAnswer: { sceneKey: key, answer } }, { onError: () => {} });
      const edition = letterRef.current?.edition.key;
      if (edition && correct !== undefined)
        track('wrap_quiz_answered', { edition, scene_key: key, correct });
    },
    [mutate, letterRef],
  );

  // An error only while there is nothing to show: a background refetch that
  // fails mid-read keeps the letter on screen.
  const currentFailed = !!current.error && current.data === null;
  const letterFailed = !!letter.error && letter.data === null;
  if (currentFailed || letterFailed) {
    const retry = currentFailed ? current.retry : letter.retry;
    return <LetterStatus year={year} onClose={onClose} error={{ message: C.loadFailed, retry }} />;
  }
  if (settledEmpty) return null;
  if (!letter.data || !design || !fontsReady) return <LetterStatus year={year} onClose={onClose} />;

  const l = letter.data;
  return (
    <>
      <LetterShell
        letter={l}
        year={l.edition.year}
        scenes={scenes}
        slideSeconds={l.edition.flags.slideSeconds}
        autoAdvance={l.edition.flags.autoAdvance}
        reduced={reduced}
        barFrom={design.barFrom}
        sealed={l.state.sealedAt !== null}
        sound={sound}
        onClose={onClose}
        onSceneEnter={onSceneEnter}
        onLayoutChange={onLayoutChange}
        writes={writes}
        onDownload={canDownload ? onDownload : undefined}
        pageShare={pageShare}
        carousel={
          pages.length > 0
            ? (back) => <CarouselView letter={l} pages={pages} reduced={reduced} onBack={back} />
            : undefined
        }
        onAnswer={onAnswer}
      />
      {offscreen && createPortal(offscreen, document.body)}
    </>
  );
}
