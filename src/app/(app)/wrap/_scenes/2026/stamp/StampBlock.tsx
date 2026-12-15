import type { ReactNode } from 'react';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { typed } from '../../../_engine/timeline';
import type { StampDrop } from '../frame';
import { Stamp, type StampFace } from './Stamp';
import type { StampView } from './stampView';
import styles from './StampBlock.module.css';

type StampBlockProps = {
  stamp: StampView;
  /** 0..1 of "Stamp n of N" typed. */
  label: number;
  drop: StampDrop;
  cap1: number;
  cap2: number;
  face: StampFace;
  nameSize: 22 | 24 | 26;
  art: ReactNode;
};

/**
 * Stamp 2 on the blue-tint page (consistency and momentum, LetterV2/V3): its
 * typed label, the stamp at 80% tilted right, and its two captions under it.
 */
export function StampBlock({
  stamp,
  label,
  drop,
  cap1,
  cap2,
  face,
  nameSize,
  art,
}: StampBlockProps) {
  const of = C.stampOf(stamp.n, stamp.of);
  return (
    <div className={styles.block}>
      {/* Typed in for the eye; said once, whole, for a screen reader. */}
      <div className={cx(wrap.mono, styles.label)} aria-hidden>
        {typed(of, label)}
      </div>
      <span className="sr-only">{of}</span>
      <Stamp
        className={styles.stamp}
        name={stamp.name}
        sub={stamp.sub}
        face={face}
        nameSize={nameSize}
        tilt={3}
        drop={drop}
        size="small"
        art={art}
        icon={stamp.icon}
        badge={stamp.key}
      />
      <div className={cx(wrap.ital, styles.cap1)} style={{ opacity: cap1 }}>
        {stamp.caption1}
      </div>
      {stamp.caption2 && (
        <div className={styles.cap2} style={{ opacity: cap2 }}>
          {stamp.caption2}
        </div>
      )}
    </div>
  );
}
