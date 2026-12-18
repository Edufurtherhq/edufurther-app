import { cx } from '@/lib/utils/cx';
import type { LaneCard, LaneRow } from './laneRows';
import styles from './SessionLanes.module.css';

function Card({ card }: { card: LaneCard | undefined }) {
  if (!card) return <span />;
  if (card.kind === 'noJoin')
    return <span className={cx(styles.card, styles.noJoin)}>{card.title}</span>;
  return (
    <span className={styles.card}>
      <span className={styles.title}>{card.title}</span>
      {card.line && <span className={styles.line}>{card.line}</span>}
    </span>
  );
}

function Time({ time }: { time: LaneRow['time'] }) {
  if (!time) return <span />;
  return (
    <span className={styles.time}>
      <span>{time.day}</span>
      <span>{time.time}</span>
    </span>
  );
}

/**
 * The drawer's two lanes: mentee events on the left, mentor events on the
 * right, the time between, admin and system events as a centred pill. The
 * lanes are visual only: each item reads as one line naming who and when.
 */
export function SessionLanes({ rows, labelledBy }: { rows: LaneRow[]; labelledBy: string }) {
  return (
    <ol className={styles.list} aria-labelledby={labelledBy}>
      {rows.map((r) => (
        <li key={r.key} className={styles.item}>
          <span className="sr-only">{r.label}</span>
          {r.kind === 'pill' ? (
            <span aria-hidden className={styles.pillRow}>
              <span className={cx(styles.pill, styles[r.tone])}>
                <span className={styles.title}>{r.title}</span>
                {r.time && <span className={styles.line}>{`${r.time.day}, ${r.time.time}`}</span>}
                {r.line && <span className={styles.line}>{r.line}</span>}
              </span>
            </span>
          ) : (
            <span aria-hidden className={styles.lanes}>
              <Card card={r.mentee} />
              <Time time={r.time} />
              <Card card={r.mentor} />
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
