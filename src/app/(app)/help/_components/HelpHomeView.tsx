'use client';

import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/atoms/Button/Button';
import { LiveRegion } from '@/components/atoms/LiveRegion/LiveRegion';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { CollapsibleSection } from '@/components/molecules/CollapsibleSection/CollapsibleSection';
import {
  HelpArticleList,
  type HelpArticleLinkItem,
} from '@/components/molecules/HelpArticleList/HelpArticleList';
import { MessageTeamButton } from '@/components/molecules/MessageTeamButton/MessageTeamButton';
import { SearchField } from '@/components/molecules/SearchField/SearchField';
import { LoadError, StateCard } from '@/components/molecules/StateCard/StateCard';
import { HELP_COPY as C, type HelpContact } from '@/lib/copy/help';
import { prefersReducedMotion } from '@/lib/utils/reducedMotion';
import styles from './HelpCentre.module.css';

export type HelpTopic = { id: string; title: string; articles: HelpArticleLinkItem[] };
export type HelpHomeData = { popular: HelpArticleLinkItem[]; topics: HelpTopic[] };
export type HelpSearch =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void; retrying: boolean }
  | { status: 'ready'; results: HelpArticleLinkItem[] };

type Props = {
  role: 'mentee' | 'mentor';
  status: 'loading' | 'error' | 'ready';
  data: HelpHomeData | undefined;
  onRetry: () => void;
  retrying: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  /** The search for what's typed, or null while it's too short to ask: keep browsing. */
  search: HelpSearch | null;
  contact: HelpContact;
  /** Message the team from the no-result state. */
  onMessage: () => void;
};

/** Feature requests' "Request a feature" form opens from this link (PR 3 reads it). */
export const REQUEST_FEATURE_HREF = '/help/requests?new=1';

/**
 * Help.dc.html home: search, Popular, Browse by topic. The four states:
 * loading (skeleton), error (Try again; checked before empty), empty, content.
 */
export function HelpHomeView(p: Props) {
  if (p.status === 'loading') return <HelpHomeSkeleton />;
  if (p.status === 'error')
    return (
      <LoadError
        framed
        radius="2xl"
        illustration="inbox"
        headingLevel={2}
        title={C.error.title}
        body={C.error.body}
        retryLabel={C.error.retry}
        onRetry={p.onRetry}
        retrying={p.retrying}
      />
    );
  const data = p.data;
  if (!data || (data.topics.length === 0 && data.popular.length === 0))
    return (
      <StateCard
        framed
        radius="2xl"
        illustration="forms"
        headingLevel={2}
        title={C.empty.title}
        body={C.empty.body}
      />
    );
  return <HelpHome {...p} data={data} />;
}

function HelpHome({
  role,
  data,
  query,
  onQueryChange,
  search,
  contact,
  onMessage,
}: Props & { data: HelpHomeData }) {
  const [openTopic, setOpenTopic] = useState<string | null>(null);
  const placeholder = useRotating(C.placeholders[role], query !== '');
  const q = query.trim();

  return (
    <div className={styles.home}>
      <div className={styles.search}>
        <SearchField
          label={C.searchLabel}
          placeholder={placeholder}
          value={query}
          onChange={onQueryChange}
          onClear={() => onQueryChange('')}
        />
      </div>
      <LiveRegion message={search ? searchMessage(search, q) : null} />

      {search ? (
        <section aria-label={C.results} className={styles.section}>
          <SearchResults q={q} search={search} contact={contact} onMessage={onMessage} />
        </section>
      ) : (
        <>
          {data.popular.length > 0 && (
            <section aria-labelledby="help-popular" className={styles.section}>
              <h2 id="help-popular" className={styles.h2}>
                {C.popular}
              </h2>
              <HelpArticleList items={data.popular} variant="popular" />
            </section>
          )}
          {data.topics.length > 0 && (
            <section aria-labelledby="help-topics" className={styles.section}>
              <h2 id="help-topics" className={styles.h2}>
                {C.topics}
              </h2>
              {data.topics.map((t) => (
                <CollapsibleSection
                  key={t.id}
                  title={t.title}
                  chip={C.count(t.articles.length)}
                  headingLevel={3}
                  // One open at a time; all closed at first (owner 2026-12-10).
                  open={openTopic === t.id}
                  onOpenChange={(open) => setOpenTopic(open ? t.id : null)}
                >
                  <HelpArticleList items={t.articles} variant="topic" />
                </CollapsibleSection>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function SearchResults({
  q,
  search,
  contact,
  onMessage,
}: {
  q: string;
  search: HelpSearch;
  contact: HelpContact;
  onMessage: () => void;
}) {
  if (search.status === 'loading')
    return (
      <div className={styles.resultsSkeleton} aria-busy="true" aria-label={C.loading}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height="64px" radius="lg" />
        ))}
      </div>
    );
  // A failed search says so (never "no results"): Try again, or a person.
  if (search.status === 'error')
    return (
      <LoadError
        framed
        radius="2xl"
        illustration="inbox"
        headingLevel={3}
        title={C.searchError.title}
        body={C.searchError.body}
        retryLabel={C.error.retry}
        onRetry={search.retry}
        retrying={search.retrying}
        extra={<MessageTeamButton contact={contact} onClick={onMessage} />}
      />
    );
  const results = search.results;
  if (results.length > 0)
    return (
      <>
        <p className={styles.count} aria-hidden>
          {C.count(results.length)}
        </p>
        <HelpArticleList items={results} variant="result" />
      </>
    );
  return (
    <>
      <p className={styles.count} aria-hidden>
        {C.noneFound}
      </p>
      <StateCard
        framed
        radius="2xl"
        illustration="search-results"
        headingLevel={3}
        title={C.noResults.title(q)}
        body={C.noResults.body}
        actions={
          <>
            <ButtonLink href={REQUEST_FEATURE_HREF} prefetch={false} variant="text" size="medium">
              {C.noResults.request}
            </ButtonLink>
            <MessageTeamButton contact={contact} onClick={onMessage} />
          </>
        }
      />
    </>
  );
}

function searchMessage(search: HelpSearch, q: string) {
  if (search.status === 'loading') return null;
  if (search.status === 'error') return { text: C.searchError.title, id: hash(`${q}:error`) };
  const n = search.results.length;
  // A new id per query, so the same count is read again for new words.
  return { text: n ? C.count(n) : C.noneFound, id: hash(`${q}:${n}`) };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

/** The search hint rotates every 3 s (Help.dc.html). */
/** Still while words are in the field, or for anyone who asked for less motion. */
function useRotating(items: readonly string[], paused: boolean) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (paused || prefersReducedMotion()) return;
    const t = setInterval(() => setI((n) => n + 1), 3000);
    return () => clearInterval(t);
  }, [paused]);
  return items[i % items.length];
}

export function HelpHomeSkeleton() {
  return (
    <div className={styles.skeleton} aria-busy="true" aria-label={C.loading} role="status">
      <Skeleton width="100%" height="48px" radius="md" className={styles.skelSearch} />
      <div className={styles.skelGrid}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={styles.skelCard}>
            <Skeleton width="50%" height="14px" />
            <Skeleton width="90%" height="10px" />
            <Skeleton width="80%" height="10px" />
            <Skeleton width="85%" height="10px" />
          </div>
        ))}
      </div>
    </div>
  );
}
