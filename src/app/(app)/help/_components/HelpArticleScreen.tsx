'use client';

import { useEffect, useMemo } from 'react';
import { HelpFooter } from '@/components/molecules/HelpFooter/HelpFooter';
import type { HelpArticleBlock } from '@/components/organisms/HelpArticle/HelpArticle';
import { track } from '@/lib/analytics/track';
import { useHelpArticle, useHelpIndex } from '@/lib/api/data/help';
import { viewStatus } from '@/lib/api/data/queryStatus';
import type { HelpArticle } from '@/types/help';
import { HelpArticleView, type HelpArticleData } from './HelpArticleView';
import { HelpVideoPlayer } from './HelpVideoPlayer';
import { articleContext } from './helpModel';
import { useHelpPage } from './useHelpPage';
import { useRetrying } from './useRetrying';
import styles from './HelpCentre.module.css';

/** `/help/articles/{key}` (Help.dc.html `view=article`). */
export function HelpArticleScreen({ articleKey }: { articleKey: string }) {
  const { gate, role, contact, messaged } = useHelpPage(
    `/help/articles/${encodeURIComponent(articleKey)}`,
  );
  const asked = gate ? null : role;
  const article = useHelpArticle(articleKey, asked);
  // The lead and Related come from the index (cached from the Help centre).
  const index = useHelpIndex(asked);
  const retry = useRetrying(article);

  const data = useMemo<HelpArticleData | undefined>(
    () => (article.data ? toView(article.data, articleContext(index.data, articleKey)) : undefined),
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

function toView(
  a: HelpArticle,
  ctx: { lead: string; related: HelpArticleData['related'] },
): HelpArticleData {
  const body: HelpArticleBlock[] = a.body.map((b) =>
    b.kind === 'html'
      ? b
      : {
          kind: 'video',
          length: null,
          player: () => <HelpVideoPlayer playbackId={b.playbackId} title={a.title} />,
        },
  );
  return {
    key: a.key,
    title: a.title,
    lead: ctx.lead,
    section: a.sectionTitle,
    body,
    related: ctx.related,
  };
}
