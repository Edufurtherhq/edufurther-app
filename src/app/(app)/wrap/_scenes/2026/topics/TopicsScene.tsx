'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { inSentence } from '@/lib/utils/format';
import { EVENT_CUES } from '@/lib/wrap/sound';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { answerFrame, askFrame, optionOrder, quizOf, type TopicsView } from './topicsFrame';
import { topicIcon } from '../../topicIcons';
import { useEarlierAnswer } from '../shared/useEarlierAnswer';
import styles from './TopicsScene.module.css';

/** The answer's length once a topic is picked (LetterV2 anim(4200)). */
export const ANSWER_MS = 4200;

const rank = (n: number) => String(n).padStart(2, '0');

/**
 * Scene 8, mentoring goal (LetterV2/V3.dc.html): a quiz. "What do you think
 * people needed your help with most?" One pick, then the real ranking, the
 * pick marked "Your guess".
 */
export function TopicsScene({ t, reduced, view, ctl }: SceneProps<TopicsView>) {
  const { topics } = view;
  const quiz = quizOf(view);
  const options = quiz?.options ?? [];
  // Back on the quiz after a pick in this playback: the pick (kept as its key), as left.
  const earlier = useEarlierAnswer(ctl, 'topics', (key) => {
    ctl.cueState({ done: true, wrong: key !== quiz?.answer });
    ctl.setMode('dwell', ANSWER_MS);
  });
  // The pick, as an index into `options`.
  const [pick, setPick] = useState<number | null>(() => {
    const k = options.findIndex((x) => x.key === earlier);
    return k >= 0 ? k : null;
  });
  const answerRef = useRef<HTMLDivElement>(null);
  const empty = !quiz;

  useEffect(() => {
    if (empty) ctl.setMode('dwell');
  }, [empty, ctl]);
  // The options go when one is picked: the answer takes the focus, and is read out.
  useEffect(() => {
    if (pick !== null) answerRef.current?.focus();
  }, [pick]);
  if (!quiz) return null;

  const choose = (k: number) => {
    if (pick !== null) return;
    ctl.firstTap();
    ctl.cue(EVENT_CUES.tap);
    const correct = options[k]!.key === quiz.answer;
    ctl.cueState({ done: true, wrong: !correct });
    ctl.answer(options[k]!.key, { correct });
    setPick(k);
    ctl.setMode('dwell', ANSWER_MS);
  };

  if (pick === null) {
    const f = askFrame(reduced ? 1 : t);
    return (
      <div className={styles.ask}>
        <div className={cx(wrap.mono, styles.kicker)}>{C.topicsKicker}</div>
        <h2 className={cx(wrap.head, styles.question)}>
          <span className="sr-only">{C.topicsAsk}</span>
          <span aria-hidden>
            {f.question}
            {!reduced && f.caret && <span className={wrap.caret} />}
          </span>
        </h2>
        <div
          className={styles.options}
          style={{ opacity: f.optionsOpacity }}
          // Not reachable before it's shown.
          inert={f.optionsOpacity === 0}
        >
          {optionOrder(options).map((k) => {
            const x = options[k]!;
            return (
              <button
                key={x.key}
                type="button"
                className={cx(styles.opt, wrap.focus)}
                onClick={() => choose(k)}
              >
                <Icon name={topicIcon(x.key)} size={22} />
                {x.displayName}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const picked = options[pick]!;
  const right = picked.key === quiz.answer;
  const verdict = right ? C.topicsRight : C.topicsWrong(inSentence(picked.displayName));
  const f = answerFrame(t, topics);

  // v2: the top topic and its sessions, no ranking and no percentages.
  if (view.top) {
    const top = view.top;
    return (
      <div className={styles.answer}>
        <div className={cx(wrap.mono, styles.kicker)}>{C.topicsKicker}</div>
        <div
          ref={answerRef}
          tabIndex={-1}
          className={cx(wrap.ital, styles.verdict)}
          style={{ opacity: f.pickOpacity }}
        >
          {verdict}
        </div>
        <h2 className={cx(wrap.head, styles.lead)}>{C.topicsLead}</h2>
        <p className="sr-only">{C.topicsSaid(inSentence(top.displayName), top.sessions)}</p>
        <div
          className={styles.top}
          style={{ opacity: f.topOpacity, transform: `translateY(${f.topY.toFixed(1)}px)` }}
          aria-hidden
        >
          <div className={styles.topHead}>
            <span className={wrap.mono}>{C.topicsTop}</span>
            {right && <span className={cx(wrap.mono, styles.topChip)}>{C.yourGuess}</span>}
          </div>
          <div className={styles.topBody}>
            <div>
              <Icon name={topicIcon(top.key)} size={28} className={styles.topIcon} />
              <div className={cx(wrap.head, styles.topName)}>{top.displayName}</div>
            </div>
          </div>
          <div className={cx(wrap.disp, styles.topSessions)}>{C.topicSessions(top.sessions)}</div>
        </div>
      </div>
    );
  }

  const [top, ...rest] = topics;
  const rank0 = pick === null ? -1 : topics.findIndex((x) => x.slug === picked.key);
  const guess = <span className={cx(wrap.mono, styles.chip)}>{C.yourGuess}</span>;
  return (
    <div className={styles.answer}>
      <div className={cx(wrap.mono, styles.kicker)}>{C.topicsKicker}</div>
      <div
        ref={answerRef}
        tabIndex={-1}
        className={cx(wrap.ital, styles.verdict)}
        style={{ opacity: f.pickOpacity }}
      >
        {verdict}
      </div>
      <h2 className={cx(wrap.head, styles.lead)}>{C.topicsLead}</h2>
      <ol className={styles.list}>
        <li
          className={styles.top}
          style={{ opacity: f.topOpacity, transform: `translateY(${f.topY.toFixed(1)}px)` }}
        >
          <div className={styles.topHead}>
            <span className={wrap.mono}>{C.topicsTop}</span>
            {rank0 === 0 && <span className={cx(wrap.mono, styles.topChip)}>{C.yourGuess}</span>}
          </div>
          <div className={styles.topBody}>
            <div>
              <Icon name={topicIcon(top!.slug)} size={28} className={styles.topIcon} />
              <div className={cx(wrap.head, styles.topName)}>{top!.displayName}</div>
            </div>
            <div className={cx(wrap.disp, styles.topPct)}>{f.topPct}%</div>
          </div>
        </li>
        {rest.map((x, j) => (
          <li key={x.slug}>
            <div className={styles.row}>
              <span className={cx(wrap.mono, styles.rank)} aria-hidden>
                {rank(j + 2)}
              </span>
              <span className={styles.name}>{x.displayName}</span>
              {rank0 === j + 1 && guess}
              <span className={cx(wrap.head, styles.pct)}>{f.rest[j]!.pct}%</span>
            </div>
            <div className={styles.track} aria-hidden>
              <div className={styles.bar} style={{ width: `${f.rest[j]!.width.toFixed(1)}%` }} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
