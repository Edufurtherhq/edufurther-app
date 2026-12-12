export const BRAND_LOGO_SRC = {
  /** The wordmark, pre-sized to 630px wide: 3x the widest place it is drawn (210). */
  full: '/brand/edufurther-logo-630.png',
  /** The swoosh mark, 128×55: already small. */
  mark: '/brand/edufurther-mark-swoosh.png',
} as const;

type BrandLogoProps = {
  variant?: keyof typeof BRAND_LOGO_SRC;
  width: number;
  height: number;
  /** "EduFurther" when the logo stands alone; empty inside a link that names itself. */
  alt?: string;
  /** Above the fold: fetched first and never lazy. */
  priority?: boolean;
  className?: string;
};

/**
 * The EduFurther logo, one place for every frame. Served as-is, never through
 * the image optimizer: each width the optimizer makes is a billed Vercel
 * transformation, and a pre-sized PNG needs none (owner's Vercel cost rules,
 * 2026-11-07). A plain <img>, not next/image: with nothing to optimise, its
 * runtime only added JS to every page's first load (twice, root and app shell).
 * width and height stay set so the box is reserved before the PNG arrives.
 */
export function BrandLogo({
  variant = 'full',
  alt = '',
  priority = false,
  ...rest
}: BrandLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-sized PNG served as-is; next/image would add only its runtime
    <img
      src={BRAND_LOGO_SRC[variant]}
      alt={alt}
      decoding="async"
      {...(priority ? { fetchPriority: 'high', loading: 'eager' } : { loading: 'lazy' })}
      {...rest}
    />
  );
}
