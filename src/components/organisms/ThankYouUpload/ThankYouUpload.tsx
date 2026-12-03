'use client';

import { useEffect, useRef } from 'react';
import { Button, ButtonLink } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { HiddenFileInput } from '@/components/atoms/HiddenFileInput/HiddenFileInput';
import { Icon } from '@/components/atoms/Icon/Icon';
import { LiveRegion } from '@/components/atoms/LiveRegion/LiveRegion';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState/EmptyState';
import { FieldError } from '@/components/molecules/FieldError/FieldError';
import { Notice } from '@/components/molecules/Notice/Notice';
import type { ThankYouRefusal } from '@/lib/api/data/thankYou';
import { supportEmail } from '@/lib/config/support';
import { THANK_YOU_COPY as COPY } from '@/lib/copy/thankYou';
import { cx } from '@/lib/utils/cx';
import { focusIfShown } from '@/lib/utils/focus';
import { mentorProfilePath } from '@/lib/utils/mentorPath';
import { VIDEO_ACCEPT } from '@/lib/utils/files';
import { formatClipLength } from '@/lib/utils/videoDuration';
import type { PickedVideo, SendProblem, ThankYouPeople, ThankYouStep } from './types';
import { VideoPreview } from './VideoPreview';
import styles from './ThankYouUpload.module.css';

export type { PickedVideo, SendProblem, ThankYouPeople, ThankYouStep } from './types';

export type ThankYouUploadProps = {
  step: ThankYouStep;
  people: ThankYouPeople;
  /** A file was picked (record or library). */
  onFile: (file: File) => void;
  onConsent: (checked: boolean) => void;
  onSend: () => void;
  /** Cancel upload. */
  onCancel: () => void;
};

/** Said at these points while the bytes leave, not every percent. */
const MILESTONES = [25, 50, 75, 100];
/** The live region's ids for a refusal: apart from the milestones', so each is said once. */
const REFUSAL_SAID: Record<ThankYouRefusal, number> = { tooLong: -1, failed: -2 };

/**
 * The thank-you video upload's screens (Thank You Video.dc.html), the page's
 * `<main>` under the logo bar. Presentational: the page fetches, decides the
 * step and owns the file. Each step's title takes focus when the step
 * changes, so a screen reader hears where it is.
 */
export function ThankYouUpload({
  step,
  people,
  onFile,
  onConsent,
  onSend,
  onCancel,
}: ThankYouUploadProps) {
  const column = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const pick = () => picker.current?.click();

  // Focus follows what the user did; the first data arriving (loading → the
  // first step) isn't that, so focus stays where the page load put it.
  const prev = useRef<ThankYouStep['kind'] | null>(null);
  useEffect(() => {
    const was = prev.current;
    prev.current = step.kind;
    if (was === null || was === 'loading') return;
    const h1 = column.current?.querySelector('h1');
    if (!h1) return;
    h1.setAttribute('tabindex', '-1');
    focusIfShown(h1);
  }, [step.kind]);

  const pct = step.kind === 'uploading' ? step.pct : null;
  const reached = pct === null ? null : [...MILESTONES].reverse().find((m) => pct >= m);
  const refusal = step.kind === 'ask' ? (step.refusal ?? null) : null;
  // A refusal is said politely through the always-present region: the title
  // takes focus (a step change), then this, then Tab reaches the button.
  const said = refusal
    ? { text: refusalText(refusal), id: REFUSAL_SAID[refusal] }
    : reached
      ? { text: COPY.uploading.milestone(reached), id: reached }
      : null;

  return (
    <main id="main" className={styles.main} data-screen-label="Thank-you video">
      <div ref={column} className={styles.column}>
        <LiveRegion message={said} />
        <HiddenFileInput ref={picker} accept={VIDEO_ACCEPT} onFile={onFile} />
        {step.kind === 'loading' && <Loading />}
        {step.kind === 'ask' && <Ask people={people} refusal={refusal} onPick={pick} />}
        {(step.kind === 'review' || step.kind === 'uploading') && (
          <Review
            step={step}
            mentor={people.mentor}
            onPick={pick}
            onConsent={onConsent}
            onSend={onSend}
            onCancel={onCancel}
          />
        )}
        {step.kind === 'processing' && (
          <div className={styles.status}>
            <Spinner size={40} />
            <h1 className={styles.title}>{COPY.processing.title}</h1>
            {/* The title takes focus; only this line changes (normal → slow), so only it is live. */}
            <p role="status" className={cx(styles.body, styles.statusBody)}>
              {step.slow ? COPY.processing.slow : COPY.processing.normal}
            </p>
          </div>
        )}
        {(step.kind === 'done' || step.kind === 'already') && (
          <Outcome already={step.kind === 'already'} people={people} />
        )}
      </div>
    </main>
  );
}

function Loading() {
  return (
    <div className={styles.loading} aria-busy="true" aria-label={COPY.loading} role="status">
      <Skeleton width="70%" height="32px" radius="md" />
      <Skeleton height="64px" radius="lg" />
      <Skeleton height="16px" radius="md" />
      <Skeleton height="48px" radius="lg" className={styles.loadingButton} />
    </div>
  );
}

function refusalText(r: ThankYouRefusal): string {
  return `${COPY.refused[r].title} ${COPY.refused[r].body}`;
}

function Ask({
  people,
  refusal,
  onPick,
}: {
  people: ThankYouPeople;
  refusal: ThankYouRefusal | null;
  onPick: () => void;
}) {
  return (
    <div className={styles.step}>
      <div className={styles.intro}>
        <h1 className={styles.title}>{COPY.ask.title(people.mentor)}</h1>
        <p className={styles.body}>{COPY.ask.body(people.mentee, people.mentor)}</p>
      </div>
      <section aria-label={COPY.ask.tipsLabel}>
        <ul className={styles.tips}>
          {COPY.ask.tips(people.mentor).map((tip) => (
            <li key={tip} className={styles.tip}>
              <Icon name="check_circle" size={20} className={styles.tipIcon} />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className={styles.stack3}>
        {refusal && (
          <Notice id="ty-refusal" tone="danger" title={COPY.refused[refusal].title} live={false}>
            {COPY.refused[refusal].body}
          </Notice>
        )}
        <Button
          size="large"
          fullWidth
          onClick={onPick}
          aria-describedby={refusal ? 'ty-refusal' : undefined}
        >
          {COPY.ask.pick}
        </Button>
        <p className={cx(styles.note, styles.deskOnly)}>{COPY.ask.desktopHint}</p>
        {people.sendBy && <p className={styles.note}>{COPY.ask.sendBy(people.sendBy)}</p>}
      </div>
    </div>
  );
}

function problemText(p: SendProblem): string {
  if (p.kind === 'rateLimited') return COPY.problems.rateLimited(p.minutes);
  if (p.kind === 'unavailable') return COPY.problems.unavailable;
  return COPY.problems.failed;
}

function fileProblemText(video: PickedVideo): string {
  if (video.problem === 'tooLong' && video.seconds !== null)
    return COPY.review.tooLong(formatClipLength(video.seconds));
  return COPY.review.notVideo;
}

function Review({
  step,
  mentor,
  onPick,
  onConsent,
  onSend,
  onCancel,
}: {
  step: Extract<ThankYouStep, { kind: 'review' | 'uploading' }>;
  mentor: string | null;
  onPick: () => void;
  onConsent: (checked: boolean) => void;
  onSend: () => void;
  onCancel: () => void;
}) {
  const uploading = step.kind === 'uploading';
  return (
    <div className={cx(styles.step, styles.stepTight)}>
      <h1 className={styles.title}>{uploading ? COPY.review.uploadingTitle : COPY.review.title}</h1>
      <VideoPreview key={step.video.url ?? 'none'} video={step.video} />
      {uploading ? (
        <Uploading pct={step.pct} onCancel={onCancel} />
      ) : step.video.problem ? (
        <>
          <FieldError>{fileProblemText(step.video)}</FieldError>
          <Button size="large" fullWidth onClick={onPick}>
            {COPY.review.pickAnother}
          </Button>
        </>
      ) : (
        <Consent
          step={step}
          mentor={mentor}
          onPick={onPick}
          onConsent={onConsent}
          onSend={onSend}
        />
      )}
    </div>
  );
}

function Uploading({ pct, onCancel }: { pct: number; onCancel: () => void }) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <div className={styles.stack2}>
      <div className={styles.progressHead}>
        <span>{COPY.uploading.label}</span>
        <span aria-hidden="true">{clamped}%</span>
      </div>
      <ProgressBar value={clamped} size="sm" aria-label={COPY.uploading.label} />
      <p className={cx(styles.note, styles.left)}>{COPY.uploading.keepOpen}</p>
      <Button variant="ghost" size="large" fullWidth onClick={onCancel}>
        {COPY.uploading.cancel}
      </Button>
    </div>
  );
}

function Consent({
  step,
  mentor,
  onPick,
  onConsent,
  onSend,
}: {
  step: Extract<ThankYouStep, { kind: 'review' }>;
  mentor: string | null;
  onPick: () => void;
  onConsent: (checked: boolean) => void;
  onSend: () => void;
}) {
  const email = supportEmail();
  const missing = step.consentMissing && !step.consent;
  const blocked = step.problem?.kind === 'rateLimited' || step.problem?.kind === 'unavailable';
  return (
    <div className={styles.stack5}>
      <div className={styles.stack2}>
        <label className={styles.consent}>
          <Checkbox
            size={18}
            className={styles.consentBox}
            checked={step.consent}
            onChange={(e) => onConsent(e.target.checked)}
            aria-invalid={missing || undefined}
            aria-describedby={missing ? 'ty-consent-err' : undefined}
          />
          <span className={styles.body}>
            {COPY.review.consent(mentor)} <a href={`mailto:${email}`}>{email}</a>.
          </span>
        </label>
        {missing && <FieldError id="ty-consent-err">{COPY.review.consentMissing}</FieldError>}
      </div>
      <div className={styles.stack2}>
        {/* Off, but focusable and named, while blocked or the length is read. */}
        <Button
          size="large"
          fullWidth
          onClick={onSend}
          unavailable={blocked || step.video.checking}
          title={step.video.checking ? COPY.review.checking : undefined}
        >
          {step.problem?.kind === 'failed' ? COPY.review.retry : COPY.review.send}
        </Button>
        {step.problem && <FieldError>{problemText(step.problem)}</FieldError>}
        <Button variant="ghost" size="large" fullWidth onClick={onPick}>
          {COPY.review.pickDifferent}
        </Button>
      </div>
    </div>
  );
}

function Outcome({ already, people }: { already: boolean; people: ThankYouPeople }) {
  return (
    <div className={styles.outcome}>
      <EmptyState
        icon="check_circle"
        tone="success"
        variant="card"
        headingLevel={1}
        fullWidthActions
        title={already ? COPY.already.title : COPY.done.title(people.mentee)}
        description={already ? COPY.already.body(people.mentor) : COPY.done.body(people.mentor)}
        actions={
          <>
            {people.mentorSlug && (
              <ButtonLink
                href={mentorProfilePath({ id: people.mentorSlug, slug: people.mentorSlug })}
                prefetch={false}
                size="large"
                fullWidth
              >
                {COPY.book(people.mentor)}
              </ButtonLink>
            )}
            <ButtonLink
              href="/"
              prefetch={false}
              size="large"
              fullWidth
              variant={people.mentorSlug ? 'secondary-outlined' : 'primary'}
            >
              {COPY.dashboard}
            </ButtonLink>
          </>
        }
      />
    </div>
  );
}
