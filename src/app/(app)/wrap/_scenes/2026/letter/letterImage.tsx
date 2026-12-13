import type { WrapLetter } from '@/lib/api/data/wraps';
import { cx } from '@/lib/utils/cx';
import { downloadFile } from '@/lib/utils/download';
import { wrapFileName } from '@/lib/wrap/fileName';
import { wrapRootClassName } from '@/styles/wrap';
import type { MountOffscreen } from '../../../_engine/types';
import { captureOffscreen, stillControls } from '../../../_capture/offscreen';
import { LetterScene } from './LetterScene';
import { letterView } from './letterView';
import styles from './letterImage.module.css';

/** The phone page the letter is drawn on, saved at 2× (780×1560). */
const PAGE = { w: 390, h: 780 } as const;
const SCALE = 2;

/**
 * The final letter page as a PNG (owner, 2026-12-11), drawn by the scene
 * itself, at rest, off screen in the dialog's own tree (`mount`), and
 * captured through the wrap's one capture path (_capture/offscreen): the page
 * the mentor sees, nothing sent anywhere. No seal hint: the PNG is a
 * keepsake, not the screen (owner, 2026-12-12), so the seal is drawn as it
 * stands and not offered. Loaded only when Download is pressed.
 */
export function renderLetterPng(
  l: WrapLetter,
  mount: MountOffscreen,
): Promise<Uint8Array<ArrayBuffer>> {
  return captureOffscreen(
    mount,
    (place) => (
      <div className={cx(wrapRootClassName, styles.host)} aria-hidden inert>
        <div ref={place} className={styles.page} data-wrap-still="">
          <LetterScene
            t={1}
            reduced
            view={{ ...letterView(l), canSeal: false }}
            ctl={stillControls()}
          />
        </div>
      </div>
    ),
    PAGE,
    SCALE,
  );
}

/** Renders the page and saves it as EduFurther-Wrap-<year>-<name>.png. */
export async function downloadLetterPng(l: WrapLetter, mount: MountOffscreen): Promise<void> {
  const png = await renderLetterPng(l, mount);
  downloadFile(wrapFileName(l.edition.year, l.mentor.firstName, 'png'), png, 'image/png');
}
