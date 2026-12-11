'use client';

import { useEffect, useMemo, useState } from 'react';
import { HelpPanel } from '@/components/templates/HelpPanel/HelpPanel';
import { track } from '@/lib/analytics/track';
import { useHelpArticle, useHelpIndex } from '@/lib/api/data/help';
import { viewStatus } from '@/lib/api/data/queryStatus';
import type { HelpRole } from '@/types/help';
import { articleContext, articleHref, toArticleView } from './helpArticles';
import { useHelpContact } from './useHelpContact';
import { useRetrying } from './useRetrying';

export type HowThisWorksPanelProps = { first: string; role: HelpRole; onClose: () => void };

/** The panel's data: the article (Related ones open in place) and Related from the index. */
export function HowThisWorksPanel(p: HowThisWorksPanelProps) {
  const { contact, messaged } = useHelpContact();
  const [key, setKey] = useState(p.first);
  const article = useHelpArticle(key, p.role);
  const index = useHelpIndex(p.role);
  const retry = useRetrying(article);

  const a = article.data;
  const data = useMemo(
    () => (a ? toArticleView(a, articleContext(index.data, key, a.relatedKeys)) : undefined),
    [a, index.data, key],
  );
  useEffect(() => {
    if (!a) return;
    track('help_article_viewed', {
      article: a.key,
      section: a.section,
      role: p.role,
      has_video: a.body.some((b) => b.kind === 'video'),
    });
  }, [a, p.role]);

  // Data that's there wins (a failed background refetch keeps the article).
  const view = viewStatus({ data: a ?? undefined, isError: !!article.error });
  const status = view === 'error' && article.error?.kind === 'notFound' ? 'notFound' : view;

  return (
    <HelpPanel
      status={status}
      article={data}
      fullHref={articleHref(key)}
      contact={contact}
      onClose={p.onClose}
      onRetry={retry.retry}
      retrying={retry.retrying}
      onVideoPlay={() => a && track('help_video_played', { article: a.key })}
      onRated={(helpful) => a && track('help_article_rated', { article: a.key, helpful })}
      onMessage={() => messaged('article')}
      onRelated={setKey}
    />
  );
}
