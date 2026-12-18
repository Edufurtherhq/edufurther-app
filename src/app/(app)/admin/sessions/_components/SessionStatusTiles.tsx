import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { KpiCard } from '@/components/molecules/KpiCard/KpiCard';
import type { SessionStatus, SessionStatusCounts } from '@/lib/api/data/adminSessions';
import { SESSION_STATUS_LABELS, SESSION_TILES } from '@/lib/copy/adminSessions';
import { formatCount } from '@/lib/utils/format';
import { SESSION_STATUSES } from './sessionLines';
import styles from './SessionStatusTiles.module.css';

/** A tile's line under its count; warning colours it amber ("3 expire within 2 h"). */
export type TileNote = { text: string; tone?: 'warning' };

type Props = {
  counts: SessionStatusCounts | null;
  /** Still on its way: placeholders the tiles' size, never zeros. */
  loading?: boolean;
  notes?: Partial<Record<SessionStatus, TileNote>>;
  selected: SessionStatus | null;
  /** Pressing the selected tile again clears the filter (null). */
  onSelect: (status: SessionStatus | null) => void;
};

/**
 * The eight status tiles above the sessions table (Option B). Each is a
 * toggle that filters the list by its status. Counts that failed to load
 * draw no tiles, as the Mentors summary does.
 */
export function SessionStatusTiles({ counts, loading = false, notes, selected, onSelect }: Props) {
  if (!counts) {
    if (!loading) return null;
    return (
      <div className={styles.row} aria-busy="true">
        <span className="sr-only">{SESSION_TILES.loading}</span>
        {SESSION_STATUSES.map((s) => (
          // As tall as a tile with a note (about 128px), so the row does not grow when counts land.
          <Skeleton key={s} height="128px" radius="xl" className={styles.tile} />
        ))}
      </div>
    );
  }
  return (
    <div role="group" aria-label={SESSION_TILES.group} className={styles.row}>
      {SESSION_STATUSES.map((s) => {
        const label = SESSION_STATUS_LABELS[s];
        const note = notes?.[s];
        const on = selected === s;
        return (
          <KpiCard
            key={s}
            size="sm"
            className={styles.tile}
            label={label}
            value={formatCount(counts[s])}
            note={note?.text}
            noteTone={note?.tone}
            pressed={on}
            onClick={() => onSelect(on ? null : s)}
            ariaLabel={SESSION_TILES.aria(label, counts[s], note?.text)}
          />
        );
      })}
    </div>
  );
}
