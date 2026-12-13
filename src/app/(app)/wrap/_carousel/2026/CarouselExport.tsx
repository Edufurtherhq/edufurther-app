'use client';

import { useEffect, useRef, useState } from 'react';
import { useLatest } from '@/lib/utils/useLatest';
import { useWrapFontsReady } from '@/styles/wrap';
import type { PageContext, ResolvedPage } from '../types';
import { CarouselPage, type CarouselGround } from './CarouselPage';
import { AT_REST } from './pageMotion';
import styles from './CarouselExport.module.css';

/** The PDF's pages: LinkedIn's 4:5 document at 1080×1350 (pt, and px per page image). */
export const PDF_PAGE = { width: 1080, height: 1350 } as const;
/** The drawn page is 432×540: 2.5× makes 1080×1350. */
const SCALE = PDF_PAGE.width / 432;
const QUALITY = 0.9;

/** "EduFurther-Wrap-2026-Goodness.pdf": the name as plain letters, digits and dashes. */
export function carouselFileName(year: number, first: string): string {
  const safe = first
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `EduFurther-Wrap-${year}-${safe || 'Mentor'}.pdf`;
}

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export type CarouselExportProps = {
  pages: readonly ResolvedPage<CarouselGround>[];
  ctx: PageContext;
  /** Page n (1-based) of `of` is being drawn. */
  onProgress: (n: number, of: number) => void;
  onDone: (pdf: Uint8Array<ArrayBuffer>) => void;
  onFail: (error: unknown) => void;
};

/**
 * The carousel as a PDF (PRD 32 PR 6d). Mounted only while it works: it draws
 * each page at rest, still (no rays turning, no twinkle), one at a time in a
 * box behind the board, captures it as a JPEG and moves on, so only one
 * page's canvas is ever held (iOS). It waits for the wrap's faces first. The
 * capture library and the PDF writer load here, on the click, never before.
 */
export function CarouselExport({ pages, ctx, onProgress, onDone, onFail }: CarouselExportProps) {
  const fontsReady = useWrapFontsReady();
  const [i, setI] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  const jpegs = useRef<Uint8Array[]>([]);
  const report = useLatest({ onProgress, onDone, onFail });
  const page = pages[i];

  useEffect(() => {
    if (!fontsReady || !page) return;
    let live = true;
    const run = async () => {
      report.current.onProgress(i + 1, pages.length);
      const { captureJpeg } = await import('@/lib/vendor/screenshot');
      // Laid out and painted before it is read.
      await frame();
      await frame();
      const node = host.current?.firstElementChild;
      if (!live || !(node instanceof HTMLElement)) return;
      const jpeg = await captureJpeg(node, {
        width: 432,
        height: 540,
        scale: SCALE,
        quality: QUALITY,
      });
      if (!live) return;
      jpegs.current[i] = jpeg;
      if (i + 1 < pages.length) {
        setI(i + 1);
        return;
      }
      const { imagePdf } = await import('@/lib/utils/imagePdf');
      if (live) report.current.onDone(imagePdf(jpegs.current, PDF_PAGE));
    };
    run().catch((e: unknown) => {
      if (live) report.current.onFail(e);
    });
    return () => {
      live = false;
    };
  }, [fontsReady, i, page, pages.length, report]);

  if (!page) return null;
  return (
    <div ref={host} className={styles.host} aria-hidden inert>
      {/* Keyed: each page a fresh node, nothing of the last one carried over. */}
      <CarouselPage
        key={page.key}
        page={page}
        n={i + 1}
        of={pages.length}
        ctx={{ ...ctx, still: true }}
        m={AT_REST}
      />
    </div>
  );
}
