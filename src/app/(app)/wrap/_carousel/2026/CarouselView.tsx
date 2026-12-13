'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { LiveRegion } from '@/components/atoms/LiveRegion/LiveRegion';
import { Snackbar } from '@/components/molecules/Snackbar/Snackbar';
import { useTimedToast } from '@/components/molecules/Snackbar/useTimedToast';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { track } from '@/lib/analytics/track';
import { WRAP_BOARD_COPY as C, WRAP_CAROUSEL_COPY as P } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { downloadFile } from '@/lib/utils/download';
import { wrapFileName } from '@/lib/wrap/fileName';
import { useLatest } from '@/lib/utils/useLatest';
import { wrap } from '@/styles/wrap';
import { wipeClip } from '../../_engine/timeline';
import { useViewport } from '../../_shell/useFit';
import type { PageContext, ResolvedPage } from '../types';
import { CarouselExport } from './CarouselExport';
import { CarouselPage, groundAttrs, type CarouselGround } from './CarouselPage';
import { CarouselPostText } from './CarouselPostText';
import { pageMotion } from './pageMotion';
import { useCarouselDeck } from './useCarouselDeck';
import styles from './CarouselView.module.css';

/** The page as drawn (CarouselV2/V3): 432×540, the PDF's 1080×1350 at 40%. */
const PAGE_W = 432;
/** Below this the board stacks (the design draws only the wide board). */
const STACK_BELOW = 900;
/** The stacked board's side margin. */
const STACK_PAD = 20;
const TOAST_MS = 2600;

export type CarouselViewProps = {
  letter: WrapLetter;
  /** The pages this letter draws, resolved from the design's registry (at least one). */
  pages: readonly ResolvedPage<CarouselGround>[];
  /** prefers-reduced-motion: no wipe, every page at rest. */
  reduced: boolean;
  /** Back to the letter, where they left it. */
  onBack: () => void;
};

/**
 * The LinkedIn carousel board in the letter dialog (CarouselV2/V3.dc.html):
 * the preview with its arrows and dots, every page as a thumbnail, and the
 * post text to go with it. ←/→ turn the pages (not while typing). Focus
 * starts on the heading. Download makes the PDF here in the browser
 * (CarouselExport); Download, Copy and the how-to show only with the
 * edition's `carousel_download` switch.
 */
export function CarouselView({ letter, pages, reduced, onBack }: CarouselViewProps) {
  const { index, t, wipe, go } = useCarouselDeck(pages.length, reduced);
  const page = pages[index] ?? pages[0]!;
  const first = letter.mentor.firstName;
  const year = letter.edition.year;
  const ctx: PageContext = useMemo(() => ({ first, year }), [first, year]);
  const title = C.title(first, year);
  const canShare = letter.edition.flags.carouselDownload;

  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  // The board mounts when Share opens it: counted once per opening (the ref
  // keeps Strict Mode's second effect run from counting it twice).
  const edition = letter.edition.key;
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    track('wrap_carousel_opened', { edition });
  }, [edition]);

  const [toast, setToast] = useTimedToast<{ text: string; stamp: number }>(TOAST_MS);
  const say = useCallback(
    (text: string) => setToast((s) => ({ text, stamp: (s?.stamp ?? 0) + 1 })),
    [setToast],
  );

  // The PDF: made while CarouselExport is mounted; each page it draws is said.
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState<{ n: number; of: number } | null>(null);
  const [exportNote, setExportNote] = useState<{ text: string; id: number } | null>(null);
  const onProgress = useCallback((n: number, of: number) => {
    setProgress({ n, of });
    setExportNote((x) => ({ text: C.preparing(n, of), id: (x?.id ?? 0) + 1 }));
  }, []);
  const endExport = () => {
    setExporting(false);
    setProgress(null);
  };
  const onDone = (pdf: Uint8Array<ArrayBuffer>) => {
    endExport();
    downloadFile(wrapFileName(year, first, 'pdf'), pdf, 'application/pdf');
    say(C.saved(pages.length));
    track('wrap_carousel_downloaded', { edition: letter.edition.key });
  };
  const onFail = () => {
    endExport();
    say(C.downloadFailed);
  };

  // Each page that arrives is announced; the first is the heading's to say.
  const [note, setNote] = useState<{ text: string; id: number } | null>(null);
  const shown = useRef(index);
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    setNote((n) => ({
      text: P.pageOf(index + 1, pages.length, page.label),
      id: (n?.id ?? 0) + 1,
    }));
  }, [index, pages.length, page.label]);

  // ←/→ turn the pages, as the arrows do; not while typing in the post text.
  const turn = useLatest((dir: -1 | 1) => go(index + dir));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('input, textarea, select, [role="slider"]')) return;
      e.preventDefault();
      turn.current(e.key === 'ArrowLeft' ? -1 : 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [turn]);

  // Stacked: the preview scales to the window's width.
  const { w } = useViewport();
  const scale = w < STACK_BELOW ? Math.min(1, (w - 2 * STACK_PAD) / PAGE_W) : 1;
  const fit = { '--preview-scale': scale.toFixed(4) } as CSSProperties;
  const wipeTo = wipe ? pages[wipe.to] : null;

  return (
    <section className={styles.board} aria-roledescription="carousel" aria-label={C.region(first)}>
      <div className={styles.bar}>
        <button type="button" className={cx(styles.back, wrap.focus)} onClick={onBack}>
          <Icon name="arrow_back" size={20} />
          {C.back}
        </button>
      </div>

      <div className={styles.sheet} data-testid="carousel-sheet">
        <header className={styles.head}>
          <div>
            <div className={cx(wrap.mono, styles.kicker)}>{C.kicker}</div>
            <h2 ref={heading} tabIndex={-1} className={cx(wrap.head, styles.title)}>
              {title.lead}
              <span className={cx(wrap.ital, styles.titleItal)}>{title.ital}</span>
            </h2>
          </div>
          <p className={styles.counter}>
            {C.counter(pages.length)}
            {canShare && C.counterDownload}
          </p>
        </header>

        <div className={styles.left} style={fit}>
          <div className={styles.previewFit}>
            <div className={styles.preview}>
              <CarouselPage
                page={page}
                n={index + 1}
                of={pages.length}
                ctx={ctx}
                m={pageMotion(t)}
              />
              {wipe && wipeTo && (
                <div
                  {...groundAttrs(wipeTo.ground)}
                  className={cx(styles.wipe, groundAttrs(wipeTo.ground).className)}
                  style={{ clipPath: wipeClip(wipe.dir, wipe.e, '50% 50%') }}
                  aria-hidden
                />
              )}
            </div>
          </div>
          <div className={styles.nav}>
            <button
              type="button"
              className={cx(styles.arrow, wrap.focus)}
              aria-label={C.prev}
              disabled={index === 0}
              onClick={() => go(index - 1)}
            >
              <Icon name="arrow_back" size={22} />
            </button>
            <div className={styles.dots} aria-hidden>
              {pages.map((p, i) => (
                <span key={p.key} className={cx(styles.dot, i === index && styles.dotOn)} />
              ))}
            </div>
            <button
              type="button"
              className={cx(styles.arrow, wrap.focus)}
              aria-label={C.next}
              disabled={index === pages.length - 1}
              onClick={() => go(index + 1)}
            >
              <Icon name="arrow_forward" size={22} />
            </button>
          </div>
        </div>

        <div className={styles.right}>
          <div className={cx(wrap.mono, styles.allPages)}>{C.allPages}</div>
          <div className={styles.thumbs}>
            {pages.map((p, i) => {
              const g = groundAttrs(p.ground);
              return (
                <button
                  key={p.key}
                  type="button"
                  {...g}
                  className={cx(styles.thumb, g.className, wrap.focus)}
                  aria-label={C.showPage(i + 1, p.label)}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => go(i)}
                >
                  <Icon name={p.icon} size={22} />
                  <span className={cx(wrap.mono, styles.thumbN)}>{i + 1}</span>
                </button>
              );
            })}
          </div>
          <CarouselPostText
            text={letter.content.carouselPost}
            canShare={canShare}
            say={say}
            onCopied={() => track('wrap_post_copied', { edition: letter.edition.key })}
            onDownload={() => setExporting(true)}
            progress={progress && C.preparing(progress.n, progress.of)}
          />
        </div>
      </div>

      <div className={styles.toast}>
        <Snackbar inline message={toast?.text ?? null} stamp={toast?.stamp ?? 0} />
      </div>
      <LiveRegion message={note} />
      <LiveRegion message={exportNote} />
      {exporting && (
        <CarouselExport
          pages={pages}
          ctx={ctx}
          onProgress={onProgress}
          onDone={onDone}
          onFail={onFail}
        />
      )}
    </section>
  );
}
