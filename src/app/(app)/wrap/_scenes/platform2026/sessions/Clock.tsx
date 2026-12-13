import { Sweep } from '../Sweep';
import styles from './SessionsScene.module.css';

/** The face's centre on its 320 box. */
const O = 160;
const f1 = (n: number) => n.toFixed(1);

/** The 60 minute ticks (every fifth long), from the design's radii. */
const TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * 2 * Math.PI;
  const major = i % 5 === 0;
  const [r0, r1] = major ? [134, 146] : [143, 146];
  const sin = Math.sin(a);
  const cos = Math.cos(a);
  return {
    major,
    d: `M${f1(O + r0 * sin)},${f1(O - r0 * cos)} L${f1(O + r1 * sin)},${f1(O - r1 * cos)}`,
  };
});

const LABELS = [
  ['00', 160, 54],
  ['15', 272, 166],
  ['30', 160, 278],
  ['45', 48, 166],
] as const;

/**
 * The average session as an hour's clock face (PlatformWrap.dc.html s4): a
 * blue wedge and the hand sweep from 12 to the average. `turn` is 0..1 of
 * the face; both move by transform (the wedge through Sweep). Decorative:
 * the scene's heading says the average.
 */
export function Clock({ turn, scale }: { turn: number; scale: number }) {
  return (
    <svg
      width="320"
      height="320"
      viewBox="0 0 320 320"
      className={styles.clock}
      style={{ transform: `scale(${scale.toFixed(3)})` }}
      aria-hidden
    >
      <circle cx={O} cy={O} r="156" className={styles.face} />
      <Sweep cx={O} cy={O} r={150} turn={turn}>
        <circle cx={O} cy={O} r="148" className={styles.wedge} />
      </Sweep>
      {TICKS.map((k, i) => (
        <path key={i} d={k.d} className={k.major ? styles.major : styles.minor} />
      ))}
      {LABELS.map(([text, x, y]) => (
        <text key={text} x={x} y={y} textAnchor="middle" className={styles.num}>
          {text}
        </text>
      ))}
      <circle cx={O} cy={O} r="156" className={styles.rim} />
      <g transform={`rotate(${(turn * 360).toFixed(1)} ${O} ${O})`}>
        <path d="M160,172 L160,34" className={styles.hand} />
        <circle cx={O} cy="34" r="7" className={styles.tip} />
      </g>
      <circle cx={O} cy={O} r="11" className={styles.hub} />
      <circle cx={O} cy={O} r="4" className={styles.pin} />
    </svg>
  );
}
