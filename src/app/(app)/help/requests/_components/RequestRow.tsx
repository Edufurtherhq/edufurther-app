import Link from 'next/link';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Tag } from '@/components/atoms/Tag/Tag';
import { VoteButton } from '@/components/molecules/VoteButton/VoteButton';
import { REQUESTS_COPY as C } from '@/lib/copy/helpRequests';
import type { FeatureRequest } from '@/types/help';
import styles from './FeatureRequests.module.css';

type RequestRowProps = {
  request: FeatureRequest;
  voted: boolean;
  onVote: () => void;
  href: string;
};

/**
 * One request on the list (Feature requests.dc.html `ideas`): the vote
 * button, then a link to its page with the title, two lines of it, its
 * status, type, area and comment count.
 */
export function RequestRow({ request: r, voted, onVote, href }: RequestRowProps) {
  return (
    <li className={styles.row}>
      <VoteButton votes={r.votes} voted={voted} title={r.title} onToggle={onVote} />
      <Link href={href} prefetch={false} className={styles.open}>
        <span className={styles.rowTitle}>{r.title}</span>
        {r.excerpt && <span className={styles.excerpt}>{r.excerpt}</span>}
        <span className={styles.meta}>
          <Tag tone={r.statusTone}>{r.statusLabel}</Tag>
          {r.type && <span>{r.type}</span>}
          {r.category && <span>{r.category}</span>}
          <span className={styles.comments}>
            <Icon name="chat_bubble" size={16} />
            {C.comments(r.comments)}
          </span>
        </span>
      </Link>
    </li>
  );
}
