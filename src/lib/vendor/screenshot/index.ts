import { domToCanvas } from 'modern-screenshot';

/**
 * A drawn element as a JPEG or a PNG, through modern-screenshot (the only place it is
 * imported; load this module with import() where it's used, so it never
 * rides in a page's bundle).
 *
 * From its docs and options (v4.7):
 * - It clones the node into an SVG foreignObject and draws that on a canvas.
 *   The node must be in the document (computed styles are read), but need not
 *   be on screen.
 * - Fonts: the @font-face rules the clone uses are fetched and embedded as
 *   data URLs. Same-origin, so no CORS trouble. Not `font.preferredFormat`:
 *   in 4.7 it filters `src` with a /g regex whose lastIndex outlives each
 *   call, so a face now and then loses its whole `src` and the page comes out
 *   in Arial with its lines overlapping (seen on the prod build, a page or two
 *   in nine). Every face we serve has one woff2 `src`, so there is nothing to
 *   choose between anyway.
 * - Images are fetched and inlined; a failed one draws empty, so <img>s are
 *   loaded and decoded first (a lazy one off screen would never load).
 * - Safari/Firefox can decode the SVG late and draw a blank first frame
 *   (`fixSvgXmlDecode` redraws `drawImageInterval` ms apart for this; the
 *   defaults stay). A blank draw is also tried once more.
 * - Canvas memory is the limit on iOS: each canvas is emptied (0×0) as soon
 *   as its image is out, so only one page's pixels are held at a time.
 * The one rasteriser for the wrap: the carousel PDF's pages (JPEG) and the
 * letter's PNG both come through here.
 */
export type CaptureOptions = {
  width: number;
  height: number;
  /** Output pixels per CSS pixel (2.5: 432×540 → 1080×1350). */
  scale: number;
  /** `jpeg` (the default) or `png`. */
  type?: 'jpeg' | 'png';
  /** JPEG quality, 0..1 (a PNG is lossless). */
  quality?: number;
};

/** True when the canvas is one flat colour (or empty): the draw failed. */
function isBlank(canvas: HTMLCanvasElement): boolean {
  const c = canvas.getContext('2d');
  if (!c || canvas.width === 0 || canvas.height === 0) return true;
  const { data } = c.getImageData(0, 0, canvas.width, canvas.height);
  // Sampled, not every pixel: a page has text and marks well spread out.
  const step = 4 * 97;
  for (let i = step; i < data.length; i += step) {
    if (
      data[i] !== data[0] ||
      data[i + 1] !== data[1] ||
      data[i + 2] !== data[2] ||
      data[i + 3] !== data[3]
    )
      return false;
  }
  return true;
}

const encode = (canvas: HTMLCanvasElement, type: 'jpeg' | 'png', quality?: number) =>
  new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error(`canvas gave no ${type}`));
        blob.arrayBuffer().then((b) => resolve(new Uint8Array(b)), reject);
      },
      `image/${type}`,
      quality,
    );
  });

/** Empty a canvas, so iOS can take its memory back at once. */
const release = (canvas: HTMLCanvasElement) => {
  canvas.width = 0;
  canvas.height = 0;
};

/** Loads and decodes the node's images first: the capture inlines what it finds loaded. */
async function imagesReady(node: HTMLElement) {
  await Promise.all(
    [...node.querySelectorAll('img')].map((img) => {
      img.loading = 'eager';
      return img.decode().catch(() => {});
    }),
  );
}

export async function captureImage(
  node: HTMLElement,
  o: CaptureOptions,
): Promise<Uint8Array<ArrayBuffer>> {
  await imagesReady(node);
  const draw = () => domToCanvas(node, { width: o.width, height: o.height, scale: o.scale });
  let canvas = await draw();
  if (isBlank(canvas)) {
    release(canvas);
    canvas = await draw();
    if (isBlank(canvas)) {
      release(canvas);
      throw new Error('the page drew blank');
    }
  }
  try {
    return await encode(canvas, o.type ?? 'jpeg', o.quality);
  } finally {
    release(canvas);
  }
}
