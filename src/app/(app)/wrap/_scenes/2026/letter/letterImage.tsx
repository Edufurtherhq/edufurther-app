import type { WrapLetter } from '@/lib/api/data/wraps';
import { cx } from '@/lib/utils/cx';
import { downloadFile } from '@/lib/utils/download';
import { wrapFileName } from '@/lib/wrap/fileName';
import { wrapRootClassName } from '@/styles/wrap';
import { LOCAL_WRITES, type MountOffscreen, type SceneControls } from '../../../_engine/types';
import { LetterScene } from './LetterScene';
import { letterView } from './letterView';
import styles from './letterImage.module.css';

/** The phone page the letter is drawn on, saved at 2× (780×1560). */
const PAGE = { w: 390, h: 780 } as const;
const SCALE = 2;
/** Longer than any draw: past it, the page never came (the dialog closed). */
const MOUNT_MS = 5000;

/** The drawn page asks nothing of a letter around it: there is none. */
const STILL: SceneControls = {
  setMode: () => {},
  next: () => {},
  goTo: () => {},
  cue: () => {},
  cueState: () => {},
  firstTap: () => {},
  toast: () => {},
  answer: () => {},
  answered: () => undefined,
  ...LOCAL_WRITES,
};

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/**
 * The final letter page as a PNG (owner, 2026-12-11), drawn by the scene
 * itself, at rest, off screen in the dialog's own tree (`mount`), and
 * captured through the wrap's one rasteriser (vendor/screenshot): the page
 * the mentor sees, nothing sent anywhere. No seal hint: the PNG is a
 * keepsake, not the screen (owner, 2026-12-12), so the seal is drawn as it
 * stands and not offered. Loaded only when Download is pressed.
 */
export async function renderLetterPng(
  l: WrapLetter,
  mount: MountOffscreen,
): Promise<Uint8Array<ArrayBuffer>> {
  // The dialog opens only once the wrap's faces are in (useWrapFontsReady);
  // this is for a face the page asks for late.
  await document.fonts?.ready;
  let drawn: (page: HTMLElement) => void = () => {};
  const placed = new Promise<HTMLElement>((resolve, reject) => {
    drawn = resolve;
    setTimeout(() => reject(new Error('the letter did not draw')), MOUNT_MS);
  });
  const unmount = mount(
    <div className={cx(wrapRootClassName, styles.host)} aria-hidden inert>
      <div
        ref={(el) => {
          if (el) drawn(el);
        }}
        className={styles.page}
      >
        <LetterScene t={1} reduced view={{ ...letterView(l), canSeal: false }} ctl={STILL} />
      </div>
    </div>,
  );
  try {
    const page = await placed;
    // Laid out (the card measures itself) and painted before it is read.
    await frame();
    await frame();
    // The same chunk as the carousel's, loaded once for both.
    const { captureImage } = await import('@/lib/vendor/screenshot');
    return await captureImage(page, { width: PAGE.w, height: PAGE.h, scale: SCALE, type: 'png' });
  } finally {
    unmount();
  }
}

/** Renders the page and saves it as EduFurther-Wrap-<year>-<name>.png. */
export async function downloadLetterPng(l: WrapLetter, mount: MountOffscreen): Promise<void> {
  const png = await renderLetterPng(l, mount);
  downloadFile(wrapFileName(l.edition.year, l.mentor.firstName, 'png'), png, 'image/png');
}
