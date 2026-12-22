import { useId } from 'react';
import { Card } from '@/components/atoms/Card/Card';
import { Tag, type TagTone } from '@/components/atoms/Tag/Tag';
import styles from './RoadmapLane.module.css';
import { plural } from '@/lib/copy/common';

export type RoadmapLaneItem = { key: string; title: string; summary: string };

type RoadmapLaneProps = {
  /** "In progress", "Planned", "Shipped recently". */
  label: string;
  /** The lane's status pill colour (the same pill as a feature request's status). */
  tone: TagTone;
  items: readonly RoadmapLaneItem[];
};

const countLabel = (n: number) => plural(n, 'item');

/**
 * One lane of What's new's Coming next (Whats new.dc.html `lanes`): the status
 * pill as its heading, how many items, and a card per item.
 */
export function RoadmapLane({ label, tone, items }: RoadmapLaneProps) {
  const id = useId();
  return (
    <section className={styles.lane} aria-labelledby={id}>
      <div className={styles.head}>
        <h3 id={id} className={styles.heading}>
          <Tag tone={tone}>{label}</Tag>
        </h3>
        <span className={styles.count}>{countLabel(items.length)}</span>
      </div>
      <ul className={styles.items}>
        {items.map((it) => (
          <Card as="li" padding="none" key={it.key} className={styles.item}>
            <span className={styles.title}>{it.title}</span>
            {it.summary && <span className={styles.summary}>{it.summary}</span>}
          </Card>
        ))}
      </ul>
    </section>
  );
}
