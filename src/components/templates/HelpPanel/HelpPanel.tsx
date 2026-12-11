'use client';

import { ButtonLink } from '@/components/atoms/Button/Button';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { MessageTeamButton } from '@/components/molecules/MessageTeamButton/MessageTeamButton';
import { LoadError, StateCard } from '@/components/molecules/StateCard/StateCard';
import {
  HelpArticle,
  type HelpArticleBlock,
  type HelpRelated,
} from '@/components/organisms/HelpArticle/HelpArticle';
import { ModalShell } from '@/components/templates/ModalShell/ModalShell';
import { HELP_COPY as C, type HelpContact } from '@/lib/copy/help';
import styles from './HelpPanel.module.css';

export type HelpPanelArticle = {
  key: string;
  title: string;
  /** A summary line above the body, when the article has one (Help articles don't: no source). */
  lead?: string;
  body: readonly HelpArticleBlock[];
  related: readonly HelpRelated[];
};

type HelpPanelProps = {
  status: 'loading' | 'error' | 'notFound' | 'ready';
  article: HelpPanelArticle | undefined;
  /** The article's page in the Help centre: "Open in Help centre". */
  fullHref: string;
  contact: HelpContact;
  onClose: () => void;
  onRetry: () => void;
  retrying?: boolean;
  onVideoPlay?: () => void;
  onRated?: (helpful: boolean) => void;
  onMessage?: () => void;
  /** A Related article picked: the panel shows it in place (Help.dc.html `on-related`). */
  onRelated?: (key: string) => void;
};

/**
 * "How this works" (Help.dc.html `panel`): a Help article opened from another
 * screen (Calendar, Integrations, booking) without leaving it. The shared
 * Modal, kind explainer, size md, a sheet on phones; the same HelpArticle body
 * as the Help centre, its lead shown (the title is the dialog's), and "Open in
 * Help centre" under it. Focus, Escape and focus back are ModalShell's.
 */
export function HelpPanel(p: HelpPanelProps) {
  const a = p.status === 'ready' ? p.article : undefined;
  return (
    <ModalShell
      title={a?.title ?? C.panel.title}
      icon="help"
      size="md"
      mobile="sheet"
      onClose={p.onClose}
    >
      <div className={styles.panel}>
        {a ? (
          <HelpArticle
            // Another article (a Related link) starts fresh.
            key={a.key}
            title={a.title}
            lead={a.lead}
            showLead
            body={a.body}
            related={a.related}
            contact={p.contact}
            onVideoPlay={p.onVideoPlay}
            onRated={p.onRated}
            onMessage={p.onMessage}
            onRelated={p.onRelated}
          />
        ) : (
          <PanelState {...p} />
        )}
        {p.status !== 'loading' && (
          <div className={styles.actions}>
            <ButtonLink href={p.fullHref} variant="text" size="small" onClick={p.onClose}>
              {C.panel.openFull}
            </ButtonLink>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

function PanelState(p: HelpPanelProps) {
  if (p.status === 'loading')
    return (
      <div className={styles.loading} role="status" aria-busy="true" aria-label={C.loading}>
        <Skeleton width="90%" height="16px" />
        <Skeleton height="auto" aspectRatio="16 / 9" radius="xl" />
        <Skeleton width="70%" height="16px" />
      </div>
    );
  // Both states' copy says "message the team below": here, it is.
  const message = <MessageTeamButton contact={p.contact} onClick={p.onMessage} />;
  if (p.status === 'error')
    return (
      <LoadError
        headingLevel={3}
        title={C.article.error.title}
        body={C.article.error.body}
        retryLabel={C.error.retry}
        onRetry={p.onRetry}
        retrying={p.retrying}
        extra={message}
      />
    );
  return (
    <StateCard
      illustration="search-results"
      headingLevel={3}
      title={C.article.notFound.title}
      body={C.article.notFound.body}
      actions={message}
    />
  );
}
