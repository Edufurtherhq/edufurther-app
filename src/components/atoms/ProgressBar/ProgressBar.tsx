import { cx } from '@/lib/utils/cx';
import styles from './ProgressBar.module.css';

type ProgressBarProps = {
  /** Progress 0–100; clamped and rounded. */
  value: number;
  /** xs 6px (profile strength, a review attribute) / sm 8px / lg 12px (DS default). */
  size?: 'xs' | 'sm' | 'lg';
  /** Show a "{pct}%" label to the right. */
  showLabel?: boolean;
  /** pill (DS default), or chart: square at the start, as the admin charts' bars. */
  shape?: 'pill' | 'chart';
  /**
   * progress (default): role="progressbar", a task under way.
   * meter: role="meter" with the same values, a measure rather than a task
   *   (profile strength; WAI-ARIA APG Meter).
   * decorative: drawn only, hidden from assistive tech, for a bar whose value
   *   the text beside it already says (a review attribute's "92%").
   */
  semantics?: 'progress' | 'meter' | 'decorative';
  /** Accessible name for the bar, e.g. "Account setup progress". */
  'aria-label'?: string;
  /** The id of a visible heading that names it: preferred over aria-label. */
  'aria-labelledby'?: string;
  /** How the value is read when the bare number isn't enough ("78%"). */
  'aria-valuetext'?: string;
  className?: string;
};

/**
 * DS ProgressBar (_ds_bundle.js feedback/ProgressBar.jsx): a track + fill with
 * an optional "{pct}%" label. The width transition uses --duration-slow, which
 * ours.css drops to 0ms under prefers-reduced-motion. A progressbar needs an
 * accessible name, so pass aria-label or aria-labelledby unless it is decorative.
 */
export function ProgressBar({
  value,
  size = 'lg',
  showLabel = false,
  shape = 'pill',
  semantics = 'progress',
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  'aria-valuetext': valueText,
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const decorative = semantics === 'decorative';
  const a11y = decorative
    ? {}
    : {
        role: semantics === 'meter' ? 'meter' : 'progressbar',
        'aria-valuenow': pct,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuetext': valueText,
        'aria-label': labelledBy ? undefined : ariaLabel,
        'aria-labelledby': labelledBy,
      };
  return (
    <div className={cx(styles.root, className)} aria-hidden={decorative || undefined}>
      <div className={cx(styles.track, styles[size], shape === 'chart' && styles.chart)} {...a11y}>
        <div className={styles.fill} style={{ width: `${pct}%` }} />
      </div>
      {showLabel && <span className={styles.label}>{pct}%</span>}
    </div>
  );
}
