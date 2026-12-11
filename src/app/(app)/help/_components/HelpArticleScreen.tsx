'use client';

import { useEffect, useMemo } from 'react';
import { HelpFooter } from '@/components/molecules/HelpFooter/HelpFooter';
import { track } from '@/lib/analytics/track';
import { useHelpArticle, useHelpIndex } from '@/lib/api/data/help';
import { viewStatus } from '@/lib/api/data/queryStatus';
import {
  articleContext,
  articleHref,
  toArticleView,
  type HelpArticleData,
} from '@/app/_shell/help/helpArticles';
import { useRetrying } from '@/app/_shell/help/useRetrying';
import { HelpArticleView } from './HelpArticleView';
import { useHelpPage } from './useHelpPage';
import styles from './HelpCentre.module.css';

/** `/help/articles/{key}` (Help.dc.html `view=article`). */
export function HelpArticleScreen({ articleKey }: { articleKey: string }) {
  const { gate, role, contact, messaged } = useHelpPage(articleHref(articleKey));
  const asked = gate ? null : role;
  const article = useHelpArticle(articleKey, asked);
  // Related comes from the index (cached from the Help centre).
  const index = useHelpIndex(asked);
  const retry = useRetrying(article);

  const data = useMemo<HelpArticleData | undefined>(
    () =>
      article.data
        ? toArticleView(
            article.data,
            articleContext(index.data, articleKey, article.data.relatedKeys),
          )
        : undefined,
    [article.data, index.data, articleKey],
  );

  const a = article.data;
  useEffect(() => {
    if (!a || !role) return;
    track('help_article_viewed', {
      article: a.key,
      section: a.section,
      role,
      has_video: a.body.some((b) => b.kind === 'video'),
    });
  }, [a, role]);

  if (gate) return gate;
  // Data that's there wins (a failed background refetch keeps the article).
  const view = viewStatus({ data: a ?? undefined, isError: !!article.error });
  const status =
    role === null
      ? 'loading'
      : view === 'error' && article.error?.kind === 'notFound'
        ? 'notFound'
        : view;

  return (
    <div className={styles.page}>
      <HelpArticleView
        status={status}
        article={data}
        onRetry={retry.retry}
        retrying={retry.retrying}
        contact={contact}
        onVideoPlay={() => a && track('help_video_played', { article: a.key })}
        onRated={(helpful) => a && track('help_article_rated', { article: a.key, helpful })}
        onMessage={() => messaged('article')}
      />
      {status !== 'loading' && (
        <HelpFooter current="help" contact={contact} onMessage={() => messaged('footer')} />
      )}
    </div>
  );
}
