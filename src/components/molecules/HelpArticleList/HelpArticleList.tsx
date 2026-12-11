import Link from 'next/link';
import { Icon } from '@/components/atoms/Icon/Icon';
import { HELP_COPY } from '@/lib/copy/help';
import { cx } from '@/lib/utils/cx';
import styles from './HelpArticleList.module.css';

export type HelpArticleLinkItem = {
  key: string;
  title: string;
  href: string;
  hasVideo: boolean;
  /** Its topic's name: shown on a search result. */
  section?: string;
};

type HelpArticleListProps = {
  items: readonly HelpArticleLinkItem[];
  /**
   * Help.dc.html's three lists of articles:
   * popular: two columns of 48px rows, a hairline under each, a blue icon;
   * topic: 44px rows inside a CollapsibleSection, a hairline between;
   * result: a card of 64px rows with the topic's name and a chevron.
   */
  variant: 'popular' | 'topic' | 'result';
};

/**
 * A list of Help articles, each one link. The icon says whether the article
 * has a video (play) or not; the link's aria-label says so.
 */
export function HelpArticleList({ items, variant }: HelpArticleListProps) {
  return (
    <ul className={cx(styles.list, styles[variant])}>
      {items.map((a) => (
        <li key={a.key} className={styles.item}>
          <Link
            href={a.href}
            className={styles.row}
            // One name, the video note included: a punctuation-led sr-only span can lose its words (failure log #51).
            aria-label={`${a.title}${a.hasVideo ? HELP_COPY.includesVideo : ''}`}
          >
            <Icon name={a.hasVideo ? 'play_circle' : 'article'} size={20} className={styles.icon} />
            <span className={styles.text}>
              <span className={styles.title}>{a.title}</span>
              {variant === 'result' && a.section && (
                <span className={styles.section}>{a.section}</span>
              )}
            </span>
            {variant === 'result' && (
              <Icon name="chevron_right" size={20} className={styles.chevron} />
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
