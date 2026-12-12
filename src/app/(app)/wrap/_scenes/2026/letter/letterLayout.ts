/**
 * The final letter page laid out for the PNG download, in the page's own px
 * (390×780), from the same numbers LetterScene.module.css uses (LetterV2.dc.html
 * scene 11). Pure: text is measured through `measure`, so it is tested
 * without a canvas.
 */

/** The page and the card on it. */
export const PAGE = { w: 390, h: 780 } as const;
export const CARD = { x: 18, y: 76, w: 354, radius: 10, stripe: 8, padX: 20, padTop: 14, padBottom: 16 };
export const SEAL = { box: 84, margin: 4, ring: 6 } as const;
export const TEXT = {
  body: 12,
  bodyLh: 1.45,
  gap: 5,
  gratitude: 22,
  gratitudeLh: 1.1,
  team: 16,
  teamLh: 1.04,
  thanks: 8.5,
  mono: 9,
  hint: 13,
  hintLh: 1.4,
} as const;
/** Where the press-and-hold hint sits (LetterV2 hintTop), without and with a P.S. */
export const HINT_TOP = { plain: 666, withPs: 684 } as const;

export type Measure = (text: string) => number;

/**
 * Greedy word wrap, as the browser does for plain text: words stay whole; a
 * word wider than the line sits on its own line. `indent` is how much of the
 * first line is already taken (the bold "P.S." before the P.S.).
 */
export function wrapLines(text: string, maxWidth: number, measure: Measure, indent = 0): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  let room = maxWidth - indent;
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && measure(next) > room) {
      lines.push(line);
      line = w;
      room = maxWidth;
    } else {
      line = next;
    }
  }
  if (line || lines.length === 0) lines.push(line);
  return lines;
}

/** Line boxes of the page, top to bottom: what LetterScene's card stacks. */
export type LetterLayout = {
  contentX: number;
  contentW: number;
  /** The letterhead row's top (logo and date). */
  headTop: number;
  labelTop: number;
  /** Each paragraph's lines and its top. */
  paragraphs: { top: number; lines: string[] }[];
  signoffTop: number;
  signoffH: number;
  gratitudeTop: number;
  teamTop: number;
  thanksTop: number;
  /** The seal's centre. */
  sealX: number;
  sealY: number;
  ps: { ruleTop: number; top: number; lines: string[] } | null;
  cardH: number;
  hintTop: number;
};

export type LayoutInput = {
  paragraphs: readonly string[];
  ps: string | null;
  /** Measures body text (12px DM Sans). */
  measureBody: Measure;
  /** The bold "P.S. " run's width. */
  psMarkWidth: number;
  /** CSS `line-height: normal` of the 9px mono, the 8.5px mono and the date row. */
  monoLine: number;
  thanksLine: number;
};

export function layoutLetter(i: LayoutInput): LetterLayout {
  const contentX = CARD.x + CARD.padX;
  const contentW = CARD.w - 2 * CARD.padX;
  const bodyLine = TEXT.body * TEXT.bodyLh;
  let y = CARD.y + CARD.stripe + CARD.padTop;

  const headTop = y;
  y += Math.max(14, i.monoLine);
  const labelTop = y + 12;
  y = labelTop + i.monoLine + 10;

  const paragraphs = i.paragraphs.map((p, n) => {
    const top = y + (n > 0 ? TEXT.gap : 0);
    const lines = wrapLines(p, contentW, i.measureBody);
    y = top + lines.length * bodyLine;
    return { top, lines };
  });

  const signoffTop = y + 12;
  const leftH =
    TEXT.gratitude * TEXT.gratitudeLh + 2 + TEXT.team * TEXT.teamLh + 5 + i.thanksLine;
  const sealH = SEAL.box + 2 * SEAL.margin;
  const signoffH = Math.max(leftH, sealH);
  const leftTop = signoffTop + (signoffH - leftH) / 2;
  const gratitudeTop = leftTop;
  const teamTop = gratitudeTop + TEXT.gratitude * TEXT.gratitudeLh + 2;
  const thanksTop = teamTop + TEXT.team * TEXT.teamLh + 5;
  const sealX = contentX + contentW - SEAL.margin - SEAL.box / 2;
  const sealY = signoffTop + signoffH / 2;
  y = signoffTop + signoffH;

  let ps: LetterLayout['ps'] = null;
  if (i.ps) {
    const ruleTop = y + 10;
    const top = ruleTop + 1 + 9;
    const lines = wrapLines(i.ps, contentW, i.measureBody, i.psMarkWidth);
    ps = { ruleTop, top, lines };
    y = top + lines.length * bodyLine;
  }

  const cardH = y + CARD.padBottom - CARD.y;
  return {
    contentX,
    contentW,
    headTop,
    labelTop,
    paragraphs,
    signoffTop,
    signoffH,
    gratitudeTop,
    teamTop,
    thanksTop,
    sealX,
    sealY,
    ps,
    cardH,
    hintTop: i.ps ? HINT_TOP.withPs : HINT_TOP.plain,
  };
}

/**
 * The airmail stripe's bands (repeating-linear-gradient 135deg: blue 12,
 * white 5, gold 12, white 5, mint 12, white 5 = 51px) along the gradient line.
 * Returns each band's start and end, by colour role, covering `length`.
 */
export type Band = { from: number; to: number; role: 'blue' | 'white' | 'gold' | 'mint' };
const PERIOD: readonly [number, number, Band['role']][] = [
  [0, 12, 'blue'],
  [12, 17, 'white'],
  [17, 29, 'gold'],
  [29, 34, 'white'],
  [34, 46, 'mint'],
  [46, 51, 'white'],
];
export function airmailBands(length: number): Band[] {
  const out: Band[] = [];
  for (let base = 0; base < length; base += 51) {
    for (const [a, b, role] of PERIOD) {
      if (base + a >= length) break;
      out.push({ from: base + a, to: Math.min(length, base + b), role });
    }
  }
  return out;
}

/** The gradient line of a 135deg gradient over a w×h box (CSS Images 3). */
export function gradientLine(w: number, h: number) {
  const a = (135 * Math.PI) / 180;
  const length = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  return { length, x0: w / 2 - (dx * length) / 2, y0: h / 2 - (dy * length) / 2, angle: Math.atan2(dy, dx) };
}
