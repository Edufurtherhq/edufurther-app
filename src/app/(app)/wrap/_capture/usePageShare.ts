'use client';

import { useCallback, useMemo, useRef } from 'react';
import { track } from '@/lib/analytics/track';
import { isPreviewing } from '@/lib/api/data/previewStore';
import { toShareableLetter, type WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { downloadFile } from '@/lib/utils/download';
import { useCopyText } from '@/lib/utils/useCopyText';
import { useLatest } from '@/lib/utils/useLatest';
import { wrapFileName } from '@/lib/wrap/fileName';
import { printedUrl } from '../_carousel/2026/pageViews';
import type { MountOffscreen, SceneControls, SceneEntry } from '../_engine/types';
import { sceneShareUrl, shareSceneImage, type SceneShareMethod } from './sceneShare';

/** Share sends the page out; Download saves it here. */
export type PageAction = 'share' | 'download';

/**
 * A page's own Share and Download, as the letter's bottom bar uses them.
 * `run` resolves with what the toast says (or null: the share sheet speaks
 * for itself) and rejects when the image could not be drawn.
 */
export type PageShare = {
  shares: (sceneKey: string) => boolean;
  run: (
    sceneKey: string,
    action: PageAction,
    answered: SceneControls['answered'],
  ) => Promise<string | null>;
};

/**
 * Per-page sharing for the mentor letter (owner, 2026-12-13): the page on
 * screen as an image that stands alone (its scene, the logo, the mentor's
 * line and profile link), drawn from the letter with no mentee named and no
 * no-show figure (toShareableLetter). The drawing code loads on the first
 * tap. The image is kept only for "Tap Share again" (the share sheet's
 * permission ran out while it was drawn), for that page as answered then:
 * the next tap sends it at once; any other outcome lets it go.
 *
 * Preview as user: download only. The admin can check the image; nothing goes
 * out as the mentor (no share sheet, no copied link) and nothing is counted.
 */
export function usePageShare(
  letter: WrapLetter | null,
  scenes: readonly SceneEntry<WrapLetter>[],
  shareable: ReadonlySet<string>,
  mount: MountOffscreen,
): PageShare | undefined {
  const { copy } = useCopyText(2000);
  const now = useLatest({ letter, scenes, copy });
  const kept = useRef<{
    letter: WrapLetter;
    key: string;
    answer: number | string | undefined;
    png: Uint8Array<ArrayBuffer>;
  } | null>(null);

  const shares = useCallback(
    (key: string) => shareable.has(key) && scenes.some((s) => s.key === key),
    [shareable, scenes],
  );

  const run = useCallback(
    async (key: string, action: PageAction, answered: SceneControls['answered']) => {
      const { letter: l, scenes: list, copy: copyLink } = now.current;
      const scene = list.find((s) => s.key === key);
      if (!l || !scene) return null;
      const url = sceneShareUrl(l.mentor.profileUrl, l.edition.year, key);
      // Taken once: kept only for the retry, and only for this page as it stands now.
      const k = kept.current;
      kept.current = null;
      const answer = answered(key);
      let png = k?.letter === l && k.key === key && k.answer === answer ? k.png : null;
      if (!png) {
        const { renderScenePng } = await import('./sceneImage');
        png = await renderScenePng(scene, toShareableLetter(l), mount, {
          answered,
          footer: { lead: C.pageImageLead(l.mentor.firstName), link: printedUrl(url) },
        });
      }
      const fileName = wrapFileName(l.edition.year, l.mentor.firstName, 'png', key);
      const image = png;
      const download = () => downloadFile(fileName, image, 'image/png');
      const preview = isPreviewing();
      const counted = (method: SceneShareMethod) => {
        if (!preview)
          track('wrap_scene_shared', { edition: l.edition.key, scene_key: key, method });
      };

      if (action === 'download') {
        download();
        counted('download');
        return preview ? C.pagePreview : C.pageSaved;
      }
      const out = await shareSceneImage({
        png: image,
        fileName,
        title: C.pageShareTitle(l.edition.year),
        text: C.pageShareText(l.edition.year),
        url,
        download,
        copy: copyLink,
        preview,
      });
      switch (out.kind) {
        case 'preview':
          return C.pagePreview;
        case 'again':
          kept.current = { letter: l, key, answer, png: image };
          return C.pageReady;
        case 'dismissed':
          return null;
        case 'shared':
          counted(out.method);
          return null;
        case 'saved':
          counted(out.method);
          return out.copied ? C.pageSavedCopied : C.pageSaved;
      }
    },
    [now, mount],
  );

  return useMemo(() => (letter ? { shares, run } : undefined), [letter, shares, run]);
}
