'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArticleBody } from '@/components/atoms/ArticleBody/ArticleBody';
import { Button } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { MessageTeamButton } from '@/components/molecules/MessageTeamButton/MessageTeamButton';
import { HELP_COPY, type HelpContact } from '@/lib/copy/help';
import styles from './HelpArticle.module.css';

const C = HELP_COPY.article;

export type HelpArticleVideo = {
  /** "0:48", shown on the frame; null when unknown. */
  length: string | null;
  /** The player, mounted only once Play is pressed (nothing loads before). */
  player: () => ReactNode;
};

/** The article in order: written parts (sanitised HTML) and videos where the author put them. */
export type HelpArticleBlock =
  { kind: 'html'; html: string } | ({ kind: 'video' } & HelpArticleVideo);

export type HelpRelated = { key: string; title: string; href: string };

type HelpArticleProps = {
  title: string;
  /** Shown above the body only with showLead (the panel, where the title is the dialog's). */
  lead?: string;
  showLead?: boolean;
  body: readonly HelpArticleBlock[];
  related: readonly HelpRelated[];
  contact: HelpContact;
  onVideoPlay?: () => void;
  onRated?: (helpful: boolean) => void;
  onMessage?: () => void;
  /**
   * A Related article picked, to show it in place (the "How this works"
   * panel, Help.dc.html `on-related`). Absent: the link goes to its page.
   * A modified click (new tab) still follows the link.
   */
  onRelated?: (key: string) => void;
};

/**
 * HelpArticle.dc.html: one article's body, for the Help centre page (and the
 * "How this works" panel later). A video is an extra, never the only way in:
 * every video article has its steps written out too. Key it by the article so
 * "Was this helpful?" and the player start fresh on another one. Blocks are
 * keyed by place: an article's blocks never reorder while it is shown.
 */
export function HelpArticle({
  title,
  lead,
  showLead = false,
  body,
  related,
  contact,
  onVideoPlay,
  onRated,
  onMessage,
  onRelated,
}: HelpArticleProps) {
  const [helpful, setHelpful] = useState<boolean | null>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const rate = (yes: boolean) => {
    setHelpful(yes);
    onRated?.(yes);
    // The pressed button goes away: keep focus in the group, not on the page body.
    groupRef.current?.focus();
  };
  const hasText = body.some((b) => b.kind === 'html' && b.html.trim() !== '');

  return (
    <div className={styles.article}>
      {showLead && lead && <p className={styles.lead}>{lead}</p>}
      {body.map((b, i) =>
        b.kind === 'video' ? (
          <HelpVideo key={i} title={title} video={b} hasText={hasText} onPlay={onVideoPlay} />
        ) : (
          b.html.trim() !== '' && <ArticleBody key={i} html={b.html} />
        ),
      )}

      <div
        ref={groupRef}
        role="group"
        aria-label={C.helpful}
        tabIndex={-1}
        className={styles.helpful}
      >
        {helpful === null && (
          <>
            <span className={styles.ask} aria-hidden>
              {C.helpful}
            </span>
            <Button variant="secondary-outlined" size="small" onClick={() => rate(true)}>
              {C.yes}
            </Button>
            <Button variant="secondary-outlined" size="small" onClick={() => rate(false)}>
              {C.no}
            </Button>
          </>
        )}
        {/* The answer replaces the buttons, so a status region is read as it mounts with its text. */}
        <span role="status" className={helpful === null ? 'sr-only' : styles.answer}>
          {helpful === true && (
            <>
              <Icon name="check_circle" size={20} className={styles.check} />
              {C.thanksYes}
            </>
          )}
          {helpful === false && C.thanksNo}
        </span>
        {helpful === false && (
          <MessageTeamButton contact={contact} size="small" onClick={onMessage} />
        )}
      </div>

      {related.length > 0 && (
        <section aria-label={C.relatedLabel} className={styles.related}>
          <span className={styles.relatedTitle} aria-hidden>
            {C.related}
          </span>
          <ul className={styles.relatedList}>
            {related.map((r) => (
              <li key={r.key}>
                <Link
                  href={r.href}
                  className={styles.relatedLink}
                  onClick={(e) => {
                    if (!onRelated || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)
                      return;
                    e.preventDefault();
                    onRelated(r.key);
                  }}
                >
                  <Icon name="article" size={18} />
                  {r.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** The video frame: a poster button until pressed, then the player in its place. */
function HelpVideo({
  title,
  video,
  hasText,
  onPlay,
}: {
  title: string;
  video: HelpArticleVideo;
  hasText: boolean;
  onPlay?: () => void;
}) {
  const [playing, setPlaying] = useState(false);
  // Play goes away when pressed: focus moves to the player that takes its place.
  const frameRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (playing) frameRef.current?.focus();
  }, [playing]);
  return (
    <figure className={styles.figure}>
      {playing ? (
        <div ref={frameRef} tabIndex={-1} className={styles.frame}>
          {video.player()}
        </div>
      ) : (
        <button
          type="button"
          className={styles.frame}
          aria-label={C.play(title, video.length)}
          onClick={() => {
            setPlaying(true);
            onPlay?.();
          }}
        >
          <span className={styles.disc} aria-hidden>
            <Icon name="play_arrow" size={36} />
          </span>
          <span className={styles.tags} aria-hidden>
            {video.length && <span className={styles.tag}>{video.length}</span>}
            <span className={styles.tag}>CC</span>
          </span>
        </button>
      )}
      <figcaption className={styles.caption}>{hasText ? C.captionWithSteps : C.caption}</figcaption>
    </figure>
  );
}
