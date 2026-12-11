'use client';

import { useRef, useState, type FormEvent } from 'react';
import { ArticleBody } from '@/components/atoms/ArticleBody/ArticleBody';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { Button, ButtonLink } from '@/components/atoms/Button/Button';
import { Textarea } from '@/components/atoms/Input/Input';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { Tag } from '@/components/atoms/Tag/Tag';
import { LoadError, StateCard } from '@/components/molecules/StateCard/StateCard';
import { FormField } from '@/components/molecules/FormField/FormField';
import { VoteButton } from '@/components/molecules/VoteButton/VoteButton';
import { COMMENT_MAX, COMMENT_MIN } from '@/lib/api/data/helpRequests';
import { REQUESTS_COPY, REQUEST_DETAIL_COPY as C } from '@/lib/copy/helpRequests';
import { formatShortDate } from '@/lib/utils/format';
import { personInitials } from '@/lib/utils/person';
import type { FeatureRequestDetail } from '@/types/help';
import styles from './FeatureRequests.module.css';

type RequestDetailViewProps = {
  status: 'loading' | 'error' | 'missing' | 'ready';
  data?: FeatureRequestDetail;
  voted: boolean;
  onVote: () => void;
  /** Resolves true once the comment is posted (the box then empties). */
  onComment: (body: string) => Promise<boolean>;
  commenting?: boolean;
  backHref: string;
  onRetry: () => void;
  retrying?: boolean;
  /** The viewer's zone, for the dates; this device's when unknown. */
  timeZone?: string;
};

/**
 * Feature requests.dc.html, a request's own page: back, the vote, title,
 * status and when, what was asked, then the comments and Add a comment.
 */
export function RequestDetailView({
  status,
  data,
  voted,
  onVote,
  onComment,
  commenting,
  backHref,
  onRetry,
  retrying,
  timeZone,
}: RequestDetailViewProps) {
  const back = (
    <ButtonLink href={backHref} variant="text" icon="arrow_back" className={styles.back}>
      {C.back}
    </ButtonLink>
  );

  if (status === 'loading')
    return (
      <div className={styles.detail} role="status" aria-busy="true" aria-label={C.loading}>
        <div className={styles.head}>
          <Skeleton width="64px" height="64px" radius="xl" />
          <span className={styles.headText}>
            <Skeleton width="70%" height="20px" radius="sm" />
            <Skeleton width="40%" height="12px" radius="sm" />
          </span>
        </div>
        <Skeleton width="100%" height="64px" radius="md" />
      </div>
    );

  if (status === 'error')
    return (
      <div className={styles.detail}>
        {back}
        <LoadError
          framed
          radius="2xl"
          illustration="inbox"
          headingLevel={2}
          title={C.error.title}
          body={REQUESTS_COPY.error.body}
          retryLabel={REQUESTS_COPY.error.retry}
          onRetry={onRetry}
          retrying={retrying}
        />
      </div>
    );

  if (status === 'missing' || !data)
    return (
      <div className={styles.detail}>
        <StateCard
          framed
          radius="2xl"
          illustration="search-results"
          headingLevel={1}
          title={C.notFound.title}
          body={C.notFound.body}
          actions={<ButtonLink href={backHref}>{C.notFound.action}</ButtonLink>}
        />
      </div>
    );

  const { request: r, comments, writable } = data;
  const category = r.category;
  const when = r.createdAt ? C.requested(formatShortDate(r.createdAt, timeZone)) : null;

  return (
    <article className={styles.detail}>
      {back}
      <div className={styles.head}>
        <VoteButton
          size="lg"
          votes={r.votes}
          voted={voted}
          title={r.title}
          onToggle={onVote}
          disabled={!writable}
        />
        <div className={styles.headText}>
          <h1 className={styles.h1}>{r.title}</h1>
          <span className={styles.byline}>
            <Tag tone={r.statusTone}>{r.statusLabel}</Tag>
            {[r.type, category, when].filter(Boolean).join(' · ')}
          </span>
        </div>
      </div>

      {r.body.map((b, i) =>
        b.kind === 'html' && b.html.trim() !== '' ? (
          <ArticleBody key={i} html={b.html} className={styles.description} />
        ) : null,
      )}

      <section className={styles.thread} aria-labelledby="request-comments">
        <h2 id="request-comments" className={styles.h3}>
          {REQUESTS_COPY.comments(comments.length)}
        </h2>
        {comments.length === 0 ? (
          <p className={styles.noComments}>{C.noComments}</p>
        ) : (
          <ul className={styles.commentList}>
            {comments.map((c) => (
              <li key={c.id} className={styles.comment}>
                <Avatar
                  size="sm"
                  initials={personInitials(...splitName(c.author))}
                  tone="plain"
                  alt=""
                />
                <div className={styles.commentBody}>
                  <span className={styles.commentHead}>
                    <span className={styles.author}>{c.author}</span>
                    {c.team && <Tag tone="progress">{C.team}</Tag>}
                    {c.createdAt && (
                      <time dateTime={c.createdAt}>{formatShortDate(c.createdAt, timeZone)}</time>
                    )}
                  </span>
                  <p className={styles.commentText}>{c.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {writable && <AddComment onComment={onComment} busy={commenting} />}
      </section>
    </article>
  );
}

/** "Kemi O." → ["Kemi", "O."], for the initials. */
function splitName(name: string): [string, string] {
  const [first = '', ...rest] = name.trim().split(/\s+/);
  return [first, rest.join(' ')];
}

function AddComment({
  onComment,
  busy,
}: {
  onComment: (body: string) => Promise<boolean>;
  busy?: boolean;
}) {
  const [text, setText] = useState('');
  const [tried, setTried] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const short = text.trim().length < COMMENT_MIN;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (short) {
      setTried(true);
      field.current?.focus();
      return;
    }
    if (await onComment(text.trim())) {
      setText('');
      setTried(false);
    }
  };

  return (
    <form className={styles.addComment} onSubmit={submit} noValidate>
      <FormField label={C.commentLabel} error={tried && short ? C.commentTooShort : undefined}>
        {({ invalid, ...control }) => (
          <Textarea
            {...control}
            ref={field}
            invalid={invalid}
            rows={3}
            maxLength={COMMENT_MAX}
            placeholder={C.commentPlaceholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        )}
      </FormField>
      <Button type="submit" size="small" busy={busy}>
        {C.post}
      </Button>
    </form>
  );
}
