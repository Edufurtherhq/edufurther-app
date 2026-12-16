'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { PUBLIC_QUOTE_BYLINE } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatLetterDate, formatTenths } from '@/lib/utils/format';
import { EVENT_CUES } from '@/lib/wrap/sound';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { NOTE_H, STACK_ROOM, ratingFrame, type RatingView } from './ratingFrame';
import type { WrapQuote, WrapReview } from '@/lib/api/data/wraps';

/** One note on the stack: a v1 quote (name and score) or a v2 review (stars and date). */
type Note = {
  id: string;
  text: string;
  by:
    // `named`: a v1 quote with no name falls back to the public byline; a review shows none.
    | { kind: 'quote'; firstName: string | null; score: number; named?: boolean }
    | { kind: 'review'; firstName: string | null; stars: number | null; writtenOn: string };
};

const fromQuote = (q: WrapQuote): Note => ({
  id: q.reviewId,
  text: q.text,
  by: { kind: 'quote', firstName: q.firstName, score: q.recommendScore },
});
// Keyed by its id; a letter sent before review ids land keys by place and date.
// On the stack (V2) a review with its recommend score signs off as V2 draws it,
// "Recommends 10/10"; without one, its stars and date. The single note (V3) keeps its year.
const fromReview = (r: WrapReview, i: number, single: boolean): Note => ({
  id: r.id ?? `${i}-${r.writtenOn}`,
  text: r.text,
  by:
    !single && r.recommendScore !== null
      ? { kind: 'quote', firstName: r.menteeFirstName, score: r.recommendScore, named: true }
      : { kind: 'review', firstName: r.menteeFirstName, stars: r.stars, writtenOn: r.writtenOn },
});

const notesOf = (v: RatingView): Note[] =>
  v.quotes.length
    ? v.quotes.map(fromQuote)
    : v.reviews.map((r, i) => fromReview(r, i, v.reviews.length === 1));
import styles from './RatingScene.module.css';

/** The quote mark's disc, card by card (LetterV2 QDOT). */
const DOTS = [styles.dotGold, styles.dotMint, styles.dotMintPale, styles.dotMintMid];

/**
 * Scene 9, rating (LetterV2/V3.dc.html): the average counts up, then the
 * mentees' notes drop in. Several notes stack and open on tap (V2); a single
 * note is shown whole, larger (V3). Notes are the mentees' own words: plain
 * text, never markup. The private letter names them by first name.
 */
export function RatingScene({ t, reduced, view, ctl }: SceneProps<RatingView>) {
  const [open, setOpen] = useState<number | null>(null);
  const { rating } = view;
  const quotes = notesOf(view);
  const f = ratingFrame(reduced ? 1 : t, rating?.value ?? null, quotes.length);
  const single = quotes.length === 1;
  // One note shows whole (V3) unless it runs past its lines: then it opens on tap like V2's.
  const wholeRef = useRef<HTMLSpanElement>(null);
  // The note found running long; a different note starts unclipped (no reset needed).
  const [clippedText, setClippedText] = useState<string | null>(null);
  const firstText = quotes[0]?.text;
  const clipped = single && firstText !== undefined && clippedText === firstText;
  useLayoutEffect(() => {
    const el = wholeRef.current;
    if (!el || firstText === undefined) return;
    // Measured again as the layout settles (the display font loading, a turn, the
    // Wide switch): once a note runs past its lines it stays a tap-to-open note.
    let live = true;
    const measure = () => {
      if (live && el.scrollHeight > el.clientHeight + 1) setClippedText(firstText);
    };
    measure();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    ro?.observe(el);
    void document.fonts?.ready.then(measure);
    return () => {
      live = false;
      ro?.disconnect();
    };
  }, [firstText, single]);

  // Each note plays its flutter as it lands (EVENT_CUES.quoteCard); not when
  // reduced motion puts them all down at once.
  const prev = useRef(t);
  useEffect(() => {
    const from = prev.current;
    prev.current = t;
    if (reduced || t <= from) return;
    for (const at of f.lands) if (from < at && t >= at) ctl.cue(EVENT_CUES.quoteCard);
  }, [t, reduced, f.lands, ctl]);

  if (!rating && !quotes.length) return null;
  const stars = rating ? Math.round(rating.value) : 0;

  return (
    <div className={styles.scene}>
      {view.reviews.length > 0 && <p className="sr-only">{C.reviewsSaid(view.reviews.length)}</p>}
      {rating && (
        <div
          className={styles.part}
          // Faded once the notes come in, but still read out: it is the scene's figure.
          style={{ opacity: f.ratingOpacity, transform: `translateY(${f.ratingY.toFixed(1)}px)` }}
        >
          {/* The figure as one block: in Wide it holds the left column, the line the right. */}
          <div className={styles.figure}>
            <div className={cx(wrap.mono, styles.kicker)}>{C.ratingKicker}</div>
            <div className={cx(wrap.disp, styles.value)} aria-hidden>
              {formatTenths(reduced ? rating.value : f.shown)}
            </div>
            <div
              className={styles.stars}
              role="img"
              aria-label={C.ratingStars(formatTenths(rating.value), rating.count)}
              style={{ opacity: f.starsOpacity }}
            >
              {Array.from({ length: 5 }, (_, i) => (
                <Icon key={i} name="star" size={36} filled={i < stars} className={styles.star} />
              ))}
            </div>
            <div className={styles.label}>{C.ratingLabel}</div>
          </div>
          {quotes.length > 0 && (
            <p className={cx(wrap.head, styles.numbers)}>
              <span className="sr-only">{C.ratingNumbers}</span>
              <span aria-hidden>
                {reduced ? C.ratingNumbers : f.numbers}
                {!reduced && f.caret && <span className={wrap.caret} />}
              </span>
            </p>
          )}
        </div>
      )}

      {quotes.length > 0 && (
        <div className={styles.part} style={{ opacity: f.quotesOpacity }}>
          <h2
            className={cx(wrap.head, styles.kind)}
            style={{ transform: `translateY(${f.quotesY.toFixed(1)}px)` }}
          >
            {C.kindLead(!single)}
            <span className={cx(wrap.ital, styles.kindWords)}>{C.kindWords}</span>
            {C.kindTail}
          </h2>
          {!single && (
            <div className={cx(wrap.mono, wrap.hint, styles.tap)} style={{ opacity: f.tapOpacity }}>
              {C.tapNote}
            </div>
          )}
          <ul className={styles.stack}>
            {quotes.map((q, i) => {
              const c = f.cards[i]!;
              const isOpen = open === i;
              const style: CSSProperties = {
                // Where the card rests on the phone's stack (Wide lays them out in a column).
                // Opened, a card in the top half keeps its top edge and grows down, so its
                // whole review never runs up into the heading.
                ...(isOpen && !single && i < quotes.length / 2
                  ? {
                      ['--card-top' as string]: `${STACK_ROOM - c.bottom - NOTE_H}px`,
                      ['--card-bottom' as string]: 'auto',
                    }
                  : { ['--card-bottom' as string]: `${c.bottom}px` }),
                // A single note has no card above its byline to keep clear of.
                ...(single ? { ['--notes-byline-clear' as string]: '0' } : {}),
                zIndex: isOpen ? 10 : i + 1,
                opacity: c.shown ? 1 : 0,
                transform: `translateY(${c.y.toFixed(1)}px) rotate(${c.r.toFixed(2)}deg) scaleY(${c.squash.toFixed(3)})`,
                boxShadow: `0 ${(18 + 30 * c.lift).toFixed(0)}px ${(30 + 30 * c.lift).toFixed(0)}px -18px rgba(9, 22, 35, ${(0.45 - 0.2 * c.lift).toFixed(2)}), 0 1px 0 rgba(9, 22, 35, 0.06)`,
              };
              const body = (
                <>
                  <span className={cx(styles.dot, DOTS[i])} aria-hidden>
                    <span className={wrap.ital}>“</span>
                  </span>
                  <span
                    ref={single ? wholeRef : undefined}
                    className={cx(
                      single ? styles.textWhole : styles.text,
                      isOpen && styles.textOpen,
                    )}
                  >
                    {q.text}
                  </span>
                  {q.by.kind === 'quote' ? (
                    <span className={styles.byline}>
                      <span className={cx(wrap.ital, styles.name)}>
                        {q.by.firstName ?? (q.by.named ? null : PUBLIC_QUOTE_BYLINE)}
                      </span>
                      <span className={cx(wrap.mono, styles.score)}>
                        {single ? C.menteeReview : C.recommends(q.by.score)}
                      </span>
                    </span>
                  ) : (
                    // A written review: its stars and date, and the mentee's first name when there is
                    // one; the single note is labelled by its year instead, as V3 draws it.
                    <ReviewByline {...q.by} single={single} />
                  )}
                </>
              );
              return (
                <li key={q.id}>
                  {single && !clipped ? (
                    <div className={styles.card} style={style}>
                      {body}
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={cx(
                        styles.card,
                        styles.cardButton,
                        wrap.focus,
                        isOpen && styles.open,
                      )}
                      style={style}
                      aria-expanded={isOpen}
                      inert={!c.landed}
                      onClick={() => {
                        ctl.cue(EVENT_CUES.tap);
                        setOpen(isOpen ? null : i);
                      }}
                    >
                      {body}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function ReviewByline({
  firstName,
  stars,
  writtenOn,
  single,
}: {
  firstName: string | null;
  stars: number | null;
  writtenOn: string;
  single: boolean;
}) {
  // One note (V3): the name and "Mentee review · year", no stars, as drawn.
  const meta = single ? (
    <span className={cx(wrap.mono, styles.score)}>{C.menteeReviewIn(writtenOn.slice(0, 4))}</span>
  ) : (
    <>
      {/* A review from before stars existed: the date alone, never "0 out of 5". */}
      {stars !== null && (
        <span className={styles.reviewStars} role="img" aria-label={C.reviewStars(stars)}>
          {Array.from({ length: 5 }, (_, s) => (
            <Icon key={s} name="star" size={16} filled={s < stars} />
          ))}
        </span>
      )}
      <span className={cx(wrap.mono, styles.score)}>{formatLetterDate(writtenOn, 'short')}</span>
    </>
  );
  // No name: the stars and the date across the row, as before names came.
  if (!firstName) return <span className={styles.byline}>{meta}</span>;
  return (
    <span className={styles.byline}>
      <span className={cx(wrap.ital, styles.name)}>{firstName}</span>
      <span className={styles.reviewMeta}>{meta}</span>
    </span>
  );
}
