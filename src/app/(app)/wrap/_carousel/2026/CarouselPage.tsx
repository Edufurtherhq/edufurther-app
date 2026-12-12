import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { PageContext, PageMotion, ResolvedPage } from '../types';
import styles from './CarouselPage.module.css';

/** The 2026 pages' grounds (CarouselV2/V3 META bg), named as the letter names its grounds. */
export type CarouselGround =
  | 'blue'
  | 'blueDeep'
  | 'mint'
  | 'blueTint'
  | 'violet'
  | 'forest'
  | 'mintTint'
  | 'paper'
  | 'gold'
  | 'navy';

/** Grounds with white ink and the white logo. */
const DARK: ReadonlySet<CarouselGround> = new Set(['blue', 'blueDeep', 'violet', 'forest', 'navy']);

/**
 * One 2026 carousel page (CarouselV2/V3.dc.html): its ground, its drawing and
 * the footer every page carries (the logo, "Goodness · 2026 · 3/9"). Drawn on
 * the design's 432×540 frame; the PDF takes the same drawing at 2.5×. Its
 * words are text, so a screen reader reads the page; pictures are hidden.
 */
export function CarouselPage({
  page,
  n,
  of,
  ctx,
  m,
  className,
}: {
  page: ResolvedPage<CarouselGround>;
  /** 1-based, among the pages this letter draws. */
  n: number;
  of: number;
  ctx: PageContext;
  m: PageMotion;
  className?: string;
}) {
  const tone = DARK.has(page.ground) ? 'dark' : 'light';
  return (
    <div
      className={cx(styles.page, className)}
      data-ground={page.ground}
      data-tone={tone}
      role="group"
      aria-roledescription="slide"
      aria-label={C.pageOf(n, of, page.label)}
    >
      {page.draw(m, ctx)}
      <div className={styles.footer}>
        <BrandLogo width={98} height={13} alt={C.logo} className={styles.logo} />
        <span className={cx(wrap.mono, styles.folio)}>{C.footer(ctx.first, ctx.year, n, of)}</span>
      </div>
    </div>
  );
}
