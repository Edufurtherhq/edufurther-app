import { useId, type ReactNode } from 'react';

type SweepProps = {
  /** The circle's centre and a radius that covers everything drawn. */
  cx: number;
  cy: number;
  r: number;
  /** How far round from 12 o'clock, clockwise: 0..1 of a turn. */
  turn: number;
  /** SVG to show only inside the swept part (a ring's stroke, a disc). */
  children: ReactNode;
};

/**
 * Shows `children` only where a hand sweeping clockwise from 12 o'clock has
 * passed: a ring drawing round (the minutes, the top topic) or a clock's
 * wedge filling. The design animates a dash offset or a path; this turns two
 * half-plane clips instead, so the motion is transform only. Each half of the
 * circle is its own clip: the right half shows up to 180°, the left past it.
 */
export function Sweep({ cx, cy, r, turn, children }: SweepProps) {
  // An id fit for url(#…): React's may carry characters a URL reference won't.
  const id = `sw${useId().replace(/[^\w-]/g, '')}`;
  if (turn <= 0) return null;
  if (turn >= 1) return <>{children}</>;
  const deg = turn * 360;
  // The half-plane on the left of the centre line, turned `a` degrees about
  // the centre, covers the angles from a − 180° to a.
  const half = (a: number) => (
    <rect
      x={cx - r}
      y={cy - r}
      width={r}
      height={2 * r}
      transform={a ? `rotate(${a.toFixed(2)} ${cx} ${cy})` : undefined}
    />
  );
  return (
    <>
      <defs>
        {/* The right half reaches half a unit over the centre line, so the two
            halves' anti-aliased edges overlap rather than leave a hairline. */}
        <clipPath id={`${id}r`}>
          <rect x={cx - 0.5} y={cy - r} width={r + 0.5} height={2 * r} />
        </clipPath>
        <clipPath id={`${id}a`}>{half(Math.min(deg, 180))}</clipPath>
        <clipPath id={`${id}b`}>{half(deg)}</clipPath>
        <clipPath id={`${id}l`}>{half(0)}</clipPath>
      </defs>
      {/* Past half way the right half is whole: no second clip, so no seam. */}
      <g clipPath={`url(#${id}r)`}>
        {deg < 180 ? <g clipPath={`url(#${id}a)`}>{children}</g> : children}
      </g>
      {deg > 180 && (
        <g clipPath={`url(#${id}l)`}>
          <g clipPath={`url(#${id}b)`}>{children}</g>
        </g>
      )}
    </>
  );
}
