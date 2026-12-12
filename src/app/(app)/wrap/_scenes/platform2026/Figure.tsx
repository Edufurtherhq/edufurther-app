import { formatCount } from '@/lib/utils/format';
import styles from './type.module.css';

/**
 * A big counted figure, its thousands commas given a little room: the
 * display face's tight tracking otherwise sets a comma into the next digit
 * ("2,184"). The design's own figures have no commas, so they draw as drawn.
 */
export function Figure({ n }: { n: number }) {
  const parts = formatCount(n).split(',');
  return parts.flatMap((p, i) =>
    i === 0
      ? [p]
      : [
          <span key={i} className={styles.sep}>
            ,
          </span>,
          p,
        ],
  );
}
