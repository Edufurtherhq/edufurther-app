'use client';

import { useEffect, useRef, type PointerEvent, type RefObject } from 'react';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { clearedFraction, clearedIn, scratchDots, shouldReveal, type Box } from './shareFrame';
import styles from './ShareScene.module.css';

/** The canvas's own pixels (LetterV2: 536×280, drawn down to the card). */
const W = 536;
const H = 280;
/** Check how much is cleared every this many moves (getImageData is not free). */
const CHECK_EVERY = 12;

type Props = {
  year: number;
  onCleared: (fraction: number) => void;
  onReveal: () => void;
  /** "1 in X" under the card: once it's uncovered, the card comes off. */
  target?: RefObject<HTMLElement | null>;
};

/** A token's value as the canvas needs it (canvas can't take var()). */
const read = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name).trim();

/**
 * The cover painted on the canvas (LetterV2 paintScratch): a blue gradient,
 * light stripes, confetti and "Scratch here". Colours and faces are the
 * wrap's tokens, read off the element.
 */
function paint(c: HTMLCanvasElement, year: number) {
  const x = c.getContext('2d');
  if (!x) return;
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, read(c, '--wrap-blue-400'));
  g.addColorStop(0.45, read(c, '--blue-500'));
  g.addColorStop(1, read(c, '--blue-700'));
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  const white = read(c, '--white');
  x.save();
  x.globalAlpha = 0.16;
  x.fillStyle = white;
  for (let i = -H; i < W; i += 34) {
    x.beginPath();
    x.moveTo(i, 0);
    x.lineTo(i + 14, 0);
    x.lineTo(i + 14 + H, H);
    x.lineTo(i + H, H);
    x.closePath();
    x.fill();
  }
  x.restore();
  const tones = [read(c, '--wrap-gold-500'), read(c, '--wrap-mint-bright'), white];
  x.globalAlpha = 0.55;
  for (const d of scratchDots(W, H)) {
    x.fillStyle = tones[d.tone] ?? white;
    x.beginPath();
    x.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    x.fill();
  }
  x.globalAlpha = 1;
  x.fillStyle = white;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  // Sizes are canvas pixels (the canvas is drawn at ~0.59 of these).
  x.font = `800 64px ${read(c, '--font-wrap-display')}`;
  x.fillText(C.scratchHere, W / 2, H / 2 - 10);
  x.font = `500 20px ${read(c, '--font-wrap-mono')}`;
  x.fillText(C.shareCard(year).toUpperCase().split('').join(' '), W / 2, H / 2 + 46);
}

/** Where an element under the card sits on the canvas, in its own pixels. */
function targetBox(c: HTMLCanvasElement, el: HTMLElement | null | undefined): Box | null {
  if (!el) return null;
  const b = c.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  if (!b.width || !b.height || !r.width) return null;
  const sx = W / b.width;
  const sy = H / b.height;
  return { x: (r.left - b.left) * sx, y: (r.top - b.top) * sy, w: r.width * sx, h: r.height * sy };
}

/**
 * The scratch card's cover. Scratching is the pointer's enhancement: the
 * "tap to reveal" button next to it does the same for keyboard and screen
 * readers, so the canvas itself is hidden from them.
 */
export function ScratchCard({ year, onCleared, onReveal, target }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<[number, number] | null>(null);
  const moves = useRef(0);

  useEffect(() => {
    if (ref.current) paint(ref.current, year);
  }, [year]);

  /** `held`: the finger is still down, so it reveals only when nearly all is gone. */
  const check = (held: boolean) => {
    const c = ref.current;
    const x = c?.getContext('2d');
    if (!c || !x) return;
    const data = x.getImageData(0, 0, W, H).data;
    const f = clearedFraction(data);
    onCleared(f);
    const box = targetBox(c, target?.current);
    if (shouldReveal(f, held, box ? clearedIn(data, W, box) : 0)) onReveal();
  };

  const scratch = (e: PointerEvent<HTMLCanvasElement>) => {
    const c = ref.current;
    const x = c?.getContext('2d');
    if (!c || !x) return;
    const b = c.getBoundingClientRect();
    if (!b.width) return;
    const px = ((e.clientX - b.left) * W) / b.width;
    const py = ((e.clientY - b.top) * H) / b.height;
    x.globalCompositeOperation = 'destination-out';
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.lineWidth = 72;
    x.beginPath();
    const from = last.current ?? [px - 0.1, py];
    x.moveTo(from[0], from[1]);
    x.lineTo(px, py);
    x.stroke();
    last.current = [px, py];
    moves.current += 1;
    if (moves.current % CHECK_EVERY === 0) check(true);
  };

  const end = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    check(false);
  };

  return (
    <canvas
      ref={ref}
      width={W}
      height={H}
      className={styles.canvas}
      aria-hidden
      onPointerDown={(e) => {
        drawing.current = true;
        last.current = null;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        scratch(e);
      }}
      onPointerMove={(e) => {
        if (drawing.current) scratch(e);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );
}
