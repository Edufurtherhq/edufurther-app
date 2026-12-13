import { shareOrCopy } from '@/lib/utils/shareLink';
import { within } from '@/lib/utils/within';

/** A copy that never answers (an unfocused window, a pending permission) reads as not copied. */
const COPY_MS = 3000;

/** How a page went out (wrap_scene_shared `method`). */
export type SceneShareMethod = 'share_sheet' | 'download' | 'copy';

/**
 * How a page's Share ended: the share sheet took it, the image was saved (and
 * the link copied, or not), the sheet was closed, the tap's permission ran
 * out while the image was drawn (`again`: the image is kept, a second tap
 * sends it), or a preview saved it only.
 */
export type SceneShareOutcome =
  | { kind: 'shared'; method: 'share_sheet' }
  | { kind: 'saved'; method: 'copy' | 'download'; copied: boolean }
  | { kind: 'dismissed' }
  | { kind: 'again' }
  | { kind: 'preview' };

/**
 * The link a shared page carries (PRD 32): the mentor's own profile link, as
 * the letter has it, with this page's campaign tags in place of the
 * carousel's.
 */
export function sceneShareUrl(profileUrl: string, year: number, sceneKey: string): string {
  const u = new URL(profileUrl);
  u.searchParams.set('utm_source', 'share');
  u.searchParams.set('utm_medium', 'social');
  u.searchParams.set('utm_campaign', `mentor_${year}`);
  u.searchParams.set('utm_content', sceneKey);
  return u.toString();
}

type ShareInput = {
  png: Uint8Array<ArrayBuffer>;
  fileName: string;
  title: string;
  /** The short line; the link goes after it (apps that take a file often drop `url`). */
  text: string;
  url: string;
  /** Saves the PNG on this device. */
  download: () => void;
  /** Copies the link and says whether it did (useCopyText). */
  copy: (text: string) => Promise<boolean>;
  /** Preview as user: nothing goes out as the mentor, the image is only saved. */
  preview: boolean;
};

/**
 * One page out, directly: the device's share sheet with the image where it
 * takes files (phones), else the image saved and the link copied (the one
 * share rule, shareOrCopy). The share sheet needs the tap's permission, which
 * drawing the image may outlast (Safari): then nothing is tried, and the
 * caller keeps the image for the next tap.
 */
export async function shareSceneImage(i: ShareInput): Promise<SceneShareOutcome> {
  if (i.preview) {
    i.download();
    return { kind: 'preview' };
  }
  const file = new File([i.png], i.fileName, { type: 'image/png' });
  const payload: ShareData = { files: [file], title: i.title, text: `${i.text} ${i.url}` };
  const sheet = typeof navigator.share === 'function' && navigator.canShare?.(payload) === true;
  if (sheet && navigator.userActivation?.isActive === false) return { kind: 'again' };
  const save = async () => {
    i.download();
    return (await within(COPY_MS, i.copy(i.url))) === true;
  };
  const saved = (copied: boolean): SceneShareOutcome => ({
    kind: 'saved',
    method: copied ? 'copy' : 'download',
    copied,
  });
  // No sheet that takes the image: never a link-only sheet, the image would be lost.
  if (!sheet) return saved(await save());
  let copied = false;
  const how = await shareOrCopy(payload, async () => (copied = await save()));
  if (how === 'native') return { kind: 'shared', method: 'share_sheet' };
  if (how === 'dismissed') return { kind: 'dismissed' };
  return saved(copied);
}
