'use client';

import Link from 'next/link';
import { ButtonLink } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { LoadError, StateCard } from '@/components/molecules/StateCard/StateCard';
import type { HelpArticleData } from '@/app/_shell/help/helpArticles';
import { HelpArticle } from '@/components/organisms/HelpArticle/HelpArticle';
import { HELP_COPY as C, type HelpContact } from '@/lib/copy/help';
import styles from './HelpCentre.module.css';

type Props = {
  status: 'loading' | 'error' | 'notFound' | 'ready';
  article: HelpArticleData | undefined;
  onRetry: () => void;
  retrying: boolean;
  contact: HelpContact;
  onVideoPlay: () => void;
  onRated: (helpful: boolean) => void;
  onMessage: () => void;
};

/**
 * Help.dc.html `view=article`: breadcrumb, title, then HelpArticle. The
 * design's lead line has no source in ProductLift (see helpArticles.articleContext).
 */
export function HelpArticleView(p: Props) {
  if (p.status === 'loading')
    return (
      <div className={styles.article} aria-busy="true" aria-label={C.loading} role="status">
        <Skeleton width="160px" height="16px" />
        <Skeleton width="70%" height="29px" />
        <Skeleton width="90%" height="16px" />
        <Skeleton height="auto" aspectRatio="16 / 9" radius="xl" />
      </div>
    );
  if (p.status === 'error')
    return (
      <LoadError
        framed
        radius="2xl"
        illustration="inbox"
        headingLevel={1}
        title={C.article.error.title}
        body={C.article.error.body}
        retryLabel={C.error.retry}
        onRetry={p.onRetry}
        retrying={p.retrying}
      />
    );
  if (p.status === 'notFound' || !p.article)
    return (
      <StateCard
        framed
        radius="2xl"
        illustration="search-results"
        headingLevel={1}
        title={C.article.notFound.title}
        body={C.article.notFound.body}
        actions={
          <ButtonLink href="/help" variant="secondary-outlined" size="medium">
            {C.article.notFound.back}
          </ButtonLink>
        }
      />
    );
  const a = p.article;
  return (
    <article className={styles.article}>
      <nav aria-label={C.article.breadcrumb}>
        <ol className={styles.crumbs}>
          <li>
            <Link href="/help" className={styles.crumbLink}>
              {C.title}
            </Link>
            <Icon name="chevron_right" size={18} className={styles.crumbSep} />
          </li>
          <li>
            <span className={styles.crumbHere}>{a.section}</span>
          </li>
        </ol>
      </nav>
      <div className={styles.heading}>
        <h1 className={styles.title}>{a.title}</h1>
      </div>
      <HelpArticle
        // A new article starts with "Was this helpful?" and the video unplayed.
        key={a.key}
        title={a.title}
        body={a.body}
        related={a.related}
        contact={p.contact}
        onVideoPlay={p.onVideoPlay}
        onRated={p.onRated}
        onMessage={p.onMessage}
      />
    </article>
  );
}
