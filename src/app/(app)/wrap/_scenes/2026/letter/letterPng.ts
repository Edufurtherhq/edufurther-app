import { BRAND_LOGO_SRC } from '@/components/atoms/BrandLogo/BrandLogo';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { wrap, wrapRootClassName } from '@/styles/wrap';
import {
  CARD,
  PAGE,
  SEAL,
  TEXT,
  airmailBands,
  gradientLine,
  layoutLetter,
  type LetterLayout,
} from './letterLayout';
import { letterView, type LetterView } from './letterView';

/**
 * The final letter page as a PNG at 2× (owner, 2026-12-11), drawn in the
 * browser onto a <canvas> from the letter's data: no library, nothing sent
 * anywhere. Fonts and colours are the wrap's own, read from the wrap root's
 * CSS (its --font-wrap-* stacks and the colour tokens), so the file matches
 * the page on screen. Loaded only when the mentor presses Download.
 */

const SCALE = 2;

/** The page's colours, by token, resolved from CSS: no literal here. */
const TOKENS = {
  paper: '--wrap-paper',
  white: '--white',
  navy: '--navy-900',
  blue: '--blue-500',
  blueDeep: '--blue-700',
  slate700: '--wrap-slate-700',
  slate900: '--wrap-slate-900',
  gold300: '--wrap-gold-300',
  gold500: '--wrap-gold-500',
  gold700: '--wrap-gold-700',
  cream: '--wrap-seal-cream',
  mint: '--wrap-mint-bright',
} as const;
type Palette = Record<keyof typeof TOKENS, string>;
type Fonts = { ui: string; display: string; serif: string; mono: string };
type Theme = { colors: Palette; fonts: Fonts; teamWidth: number };

/**
 * Reads the fonts and colours under a temporary wrap root (where --ff-wrap-*
 * exist), and how wide the page sets "The EduFurther team": its display face
 * runs at optical size 48 there, which a canvas can't ask for, so the PNG
 * fits the line to the page's width.
 */
function readTheme(): Theme {
  const el = document.createElement('div');
  el.className = wrapRootClassName;
  el.style.position = 'fixed';
  el.style.visibility = 'hidden';
  el.style.left = '-9999px';
  const team = document.createElement('span');
  team.className = wrap.head ?? '';
  team.style.fontSize = 'var(--wrap-text-16)';
  team.style.whiteSpace = 'nowrap';
  team.textContent = C.signedBy;
  el.appendChild(team);
  document.body.appendChild(el);
  try {
    const teamWidth = team.getBoundingClientRect().width;
    const cs = getComputedStyle(el);
    const v = (name: string) => cs.getPropertyValue(name).trim();
    const colors = Object.fromEntries(
      Object.entries(TOKENS).map(([k, name]) => [k, v(name)]),
    ) as Palette;
    const fonts = {
      ui: v('--font-ui') || cs.fontFamily,
      display: v('--font-wrap-display'),
      serif: v('--font-wrap-serif'),
      mono: v('--font-wrap-mono'),
    };
    return { colors, fonts, teamWidth };
  } finally {
    el.remove();
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`image ${src}`));
    img.src = src;
  });
}

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

/** Sets the font, and the mono's tracking (0.14em) where the canvas supports it. */
function font(ctx: Ctx, spec: string, trackingPx = 0) {
  ctx.font = spec;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${trackingPx}px`;
}

/** CSS `line-height: normal` for the current font: its ascent + descent. */
function normalLine(ctx: Ctx) {
  const m = ctx.measureText('Hg');
  return { line: m.fontBoundingBoxAscent + m.fontBoundingBoxDescent, ascent: m.fontBoundingBoxAscent };
}

/** Writes one line in a CSS line box `lineH` tall starting at `top`. */
function line(ctx: Ctx, text: string, x: number, top: number, lineH: number) {
  const { line: content, ascent } = normalLine(ctx);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, top + (lineH - content) / 2 + ascent);
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function airmail(ctx: Ctx, x: number, y: number, w: number, h: number, c: Palette) {
  const g = gradientLine(w, h);
  const fill = { blue: c.blue, white: c.white, gold: c.gold500, mint: c.mint };
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(x + g.x0, y + g.y0);
  ctx.rotate(g.angle);
  for (const b of airmailBands(g.length)) {
    ctx.fillStyle = fill[b.role];
    // Each band is a strip across the gradient line, long enough to cover the box.
    ctx.fillRect(b.from, -g.length, b.to - b.from + 0.5, 2 * g.length);
  }
  ctx.restore();
}

function drawSeal(
  ctx: Ctx,
  cx: number,
  cy: number,
  sealed: boolean,
  c: Palette,
  mark: HTMLImageElement,
) {
  const R = SEAL.box / 2;
  // The hold ring: full and blue once sealed, else its faint track.
  ctx.beginPath();
  ctx.arc(cx, cy, R + SEAL.ring / 2, 0, Math.PI * 2);
  ctx.lineWidth = SEAL.ring;
  ctx.strokeStyle = sealed ? c.blue : 'rgba(9, 22, 35, 0.1)';
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  if (sealed) ctx.rotate((-8 * Math.PI) / 180);
  // The wax: radial-gradient(circle at 38% 32%, gold-300, gold-500 55%, gold-700).
  const gx = -R + 0.38 * SEAL.box;
  const gy = -R + 0.32 * SEAL.box;
  const far = Math.hypot(R - gx, R - gy);
  ctx.save();
  ctx.shadowColor = 'rgba(9, 22, 35, 0.5)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 6;
  const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, far);
  grad.addColorStop(0, c.gold300);
  grad.addColorStop(0.55, c.gold500);
  grad.addColorStop(1, c.gold700);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // inset 0 0 0 4.5px navy, under inset 0 0 0 3px white .18.
  const ring = (inner: number, style: string) => {
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.arc(0, 0, R - inner, 0, Math.PI * 2, true);
    ctx.fillStyle = style;
    ctx.fill();
  };
  ring(4.5, c.navy);
  ring(3, 'rgba(255, 255, 255, 0.18)');
  // The cream centre, 52px, ringed 1.5px navy, with the mark 38px wide.
  ctx.beginPath();
  ctx.arc(0, 0, 27.5, 0, Math.PI * 2);
  ctx.fillStyle = c.navy;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fillStyle = c.cream;
  ctx.fill();
  const mw = 38;
  const mh = (mark.naturalHeight / mark.naturalWidth) * mw || 16;
  ctx.drawImage(mark, -mw / 2, -mh / 2, mw, mh);
  ctx.restore();
}

/** Draws the page onto `ctx` (already scaled to page px). */
function drawPage(
  ctx: Ctx,
  v: LetterView,
  L: LetterLayout,
  t: Theme,
  img: { logo: HTMLImageElement; mark: HTMLImageElement },
) {
  const { colors: c, fonts: f } = t;
  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, PAGE.w, PAGE.h);

  // The card and its shadow (0 24px 40px -24px navy .45, drawn as the canvas can).
  ctx.save();
  ctx.shadowColor = 'rgba(9, 22, 35, 0.3)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, CARD.x + 8, CARD.y + 16, CARD.w - 16, L.cardH - 16, CARD.radius);
  ctx.fillStyle = c.white;
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, CARD.x, CARD.y, CARD.w, L.cardH, CARD.radius);
  ctx.fillStyle = c.white;
  ctx.fill();
  ctx.clip();
  airmail(ctx, CARD.x, CARD.y, CARD.w, CARD.stripe, c);
  ctx.restore();

  // Letterhead: the logo (14px high) and the date, centred on one row.
  const logoH = 14;
  const logoW = (img.logo.naturalWidth / img.logo.naturalHeight) * logoH || 105;
  font(ctx, `500 ${TEXT.mono}px ${f.mono}`, 0.14 * TEXT.mono);
  const mono = normalLine(ctx).line;
  const rowH = Math.max(logoH, mono);
  ctx.drawImage(img.logo, L.contentX, L.headTop + (rowH - logoH) / 2, logoW, logoH);
  ctx.fillStyle = c.slate700;
  ctx.textAlign = 'right';
  // Tracking adds after the last letter too, as CSS does: the run ends a step in.
  line(ctx, v.dated.toUpperCase(), L.contentX + L.contentW + 0.14 * TEXT.mono, L.headTop + (rowH - mono) / 2, mono);
  ctx.textAlign = 'left';
  ctx.fillStyle = c.blueDeep;
  line(ctx, C.letterLabel.toUpperCase(), L.contentX, L.labelTop, mono);

  // The letter.
  const bodyLine = TEXT.body * TEXT.bodyLh;
  font(ctx, `400 ${TEXT.body}px ${f.ui}`);
  ctx.fillStyle = c.slate900;
  for (const p of L.paragraphs) {
    p.lines.forEach((l, i) => line(ctx, l, L.contentX, p.top + i * bodyLine, bodyLine));
  }

  // Signed by the team.
  font(ctx, `italic 400 ${TEXT.gratitude}px ${f.serif}`, -0.005 * TEXT.gratitude);
  ctx.fillStyle = c.blue;
  line(ctx, C.withGratitude, L.contentX, L.gratitudeTop, TEXT.gratitude * TEXT.gratitudeLh);
  font(ctx, `700 ${TEXT.team}px ${f.display}`, -0.025 * TEXT.team);
  ctx.fillStyle = c.navy;
  const drawn = ctx.measureText(C.signedBy).width;
  ctx.save();
  ctx.translate(L.contentX, 0);
  if (t.teamWidth > 0 && drawn > 0) ctx.scale(t.teamWidth / drawn, 1);
  line(ctx, C.signedBy, 0, L.teamTop, TEXT.team * TEXT.teamLh);
  ctx.restore();
  font(ctx, `500 ${TEXT.thanks}px ${f.mono}`, 0.14 * TEXT.thanks);
  ctx.fillStyle = c.slate700;
  line(ctx, v.thanks.toUpperCase(), L.contentX, L.thanksTop, normalLine(ctx).line);

  drawSeal(ctx, L.sealX, L.sealY, v.sealed, c, img.mark);

  // The mentor's P.S.: a dashed rule, then "P.S." in bold blue and the text.
  if (L.ps && v.ps) {
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(9, 22, 35, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(L.contentX, L.ps.ruleTop + 0.5);
    ctx.lineTo(L.contentX + L.contentW, L.ps.ruleTop + 0.5);
    ctx.stroke();
    ctx.restore();
    font(ctx, `700 ${TEXT.body}px ${f.ui}`);
    const mark = `${C.ps} `;
    const markW = ctx.measureText(mark).width;
    ctx.fillStyle = c.blue;
    line(ctx, C.ps, L.contentX, L.ps.top, bodyLine);
    font(ctx, `400 ${TEXT.body}px ${f.ui}`);
    ctx.fillStyle = c.slate900;
    L.ps.lines.forEach((l, i) =>
      line(ctx, l, L.contentX + (i === 0 ? markW : 0), L.ps!.top + i * bodyLine, bodyLine),
    );
  }

  // "Press and hold the seal…", as the page shows it until it is sealed.
  if (v.canSeal && !v.sealed) {
    font(ctx, `600 ${TEXT.hint}px ${f.ui}`);
    ctx.fillStyle = c.navy;
    ctx.textAlign = 'center';
    line(ctx, C.sealHint, PAGE.w / 2, L.hintTop, TEXT.hint * TEXT.hintLh);
    ctx.textAlign = 'left';
  }
}

/** The page as a PNG blob, 780×1560. */
export async function renderLetterPng(l: WrapLetter): Promise<Blob> {
  const v = letterView(l);
  const theme = readTheme();
  const { fonts: f } = theme;
  await Promise.all(
    [
      `400 12px ${f.ui}`,
      `600 13px ${f.ui}`,
      `700 12px ${f.ui}`,
      `700 16px ${f.display}`,
      `italic 400 22px ${f.serif}`,
      `500 9px ${f.mono}`,
    ].map((s) => document.fonts.load(s)),
  );
  const [logo, mark] = await Promise.all([
    loadImage(BRAND_LOGO_SRC.full),
    loadImage(BRAND_LOGO_SRC.mark),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = PAGE.w * SCALE;
  canvas.height = PAGE.h * SCALE;
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('no canvas');
  ctx.scale(SCALE, SCALE);

  font(ctx, `500 ${TEXT.mono}px ${f.mono}`, 0.14 * TEXT.mono);
  const monoLine = normalLine(ctx).line;
  font(ctx, `500 ${TEXT.thanks}px ${f.mono}`, 0.14 * TEXT.thanks);
  const thanksLine = normalLine(ctx).line;
  font(ctx, `700 ${TEXT.body}px ${f.ui}`);
  const psMarkWidth = ctx.measureText(`${C.ps} `).width;
  font(ctx, `400 ${TEXT.body}px ${f.ui}`);
  const layout = layoutLetter({
    paragraphs: v.paragraphs,
    ps: v.ps,
    measureBody: (s) => ctx.measureText(s).width,
    psMarkWidth,
    monoLine,
    thanksLine,
  });

  drawPage(ctx, v, layout, theme, { logo, mark });
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no png'))), 'image/png'),
  );
}

/** Renders the page and saves it as edufurther-<year>-letter.png. */
export async function downloadLetterPng(l: WrapLetter): Promise<void> {
  const blob = await renderLetterPng(l);
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = C.letterFile(l.edition.year);
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    // Give the browser a moment to start the save before the URL goes.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}
