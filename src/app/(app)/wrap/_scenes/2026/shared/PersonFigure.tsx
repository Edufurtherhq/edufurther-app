/**
 * One person, as reach's grid draws them (LetterV2): a head and shoulders on a
 * 34px square, filled by the caller's `fill`. Decorative: the scene says the
 * count in words. Reach and returning draw the same figure.
 */
export function PersonFigure() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
      <circle cx="17" cy="10" r="6.5" />
      <path d="M5,32 C5,23 10,18.5 17,18.5 C24,18.5 29,23 29,32 Z" />
    </svg>
  );
}
