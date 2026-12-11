import { cx } from '@/lib/utils/cx';
import styles from './NewDot.module.css';

/**
 * The "new update" dot (AppShell.dc.html `helpNew`: on Help and on What's new):
 * 8px, blue. Decorative: the row it sits on carries ", new update" in its own
 * accessible name (`newUpdateName`), so the dot is hidden from screen readers.
 */
export function NewDot({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cx(styles.dot, className)} />;
}

/** A row's accessible name when it carries the dot. */
export function newUpdateName(label: string, dot: boolean | undefined): string {
  return dot ? `${label}, new update` : label;
}
