'use client';

import { useCallback, useEffect, useId, useRef, type ComponentType } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { LiveRegion } from '@/components/atoms/LiveRegion/LiveRegion';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { IconPicker } from '@/components/molecules/IconPicker/IconPicker';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import { WizardSteps } from '@/components/molecules/WizardSteps/WizardSteps';
import { DETAILS_COPY, SESSIONS_COPY, STEP_COPY, WIZARD_COPY } from '@/lib/copy/sessionTypes';
import { step1Missing, type Draft, type FieldErrors } from '@/lib/utils/sessionTypeDraft';
import type { Topic } from '@/types/mentor';
import type { SessionIcon } from '@/types/sessionType';
import { CoreDetailsStep } from './CoreDetailsStep';
import type { Defaults, DefaultsStatus, WeeklyStatus } from './SchedulingStep';
import styles from './SessionTypeWizard.module.css';
import { FieldError } from '@/components/molecules/FieldError/FieldError';
import { Notice } from '@/components/molecules/Notice/Notice';

/** Drawn in the card while a step's code loads, about as tall as the step. */
function StepLoading() {
  return (
    <div className={styles.stepLoading} role="status" aria-label="Loading">
      <Skeleton height="44px" radius="md" />
      <Skeleton height="44px" radius="md" />
      <Skeleton height="120px" radius="md" />
    </div>
  );
}

/**
 * A loaded step that says when it's drawn, so focus waiting for one of its
 * fields (a refused Save sending the mentor back) lands once it's there.
 */
function reportsShown<P extends object>(StepBody: ComponentType<P>) {
  return function ShownStep({ onShown, ...props }: P & { onShown: () => void }) {
    useEffect(() => onShown(), [onShown]);
    return <StepBody {...(props as P)} />;
  };
}

// Only step 1 is on screen at first paint: steps 2–4 (and the select,
// calendar and time-zone code they bring) load apart (performance budget,
// 350kB first-load JS), preloaded on idle so moving on is near-instant. A
// failed load says so in the card, with Try again.
const IntakeQuestionsStep = lazyPart(
  () => import('./IntakeQuestionsStep').then((m) => reportsShown(m.IntakeQuestionsStep)),
  { loading: StepLoading },
);
const SchedulingStep = lazyPart(
  () => import('./SchedulingStep').then((m) => reportsShown(m.SchedulingStep)),
  { loading: StepLoading },
);
const ReviewStep = lazyPart(() => import('./ReviewStep').then((m) => reportsShown(m.ReviewStep)), {
  loading: StepLoading,
});

export type Step = 1 | 2 | 3 | 4;

/**
 * The fields a refused try can send the mentor back to, in the order they're
 * drawn: the first with an error gets focus (step 1's, then step 3's Video).
 */
const GAP_FIELDS = ['name', 'description', 'topics', 'stage', 'venue'] as const;

/** Session Types.dc.html `stepDefs` (copy research). */
export const STEPS = STEP_COPY;

type SessionTypeWizardProps = {
  title: string;
  step: Step;
  /** Furthest step reached; later steps are locked. */
  reached: Step;
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
  errors: FieldErrors;
  /** Counts each Continue that found gaps: focus goes to the first, the message repeats. */
  attempt: number;
  /** A whole-form message (a refused publish, a failed load), announced. */
  formError?: string | null;
  topics: Topic[];
  /** Automatic icon for the current topics. */
  autoIcon: SessionIcon;
  defaults: Defaults | null;
  /** Whether `defaults` is the mentor's own yet: never shown as "my default" otherwise. */
  defaultsStatus: DefaultsStatus;
  onRetryDefaults: () => void;
  weekly: WeeklyStatus;
  onRetryWeekly: () => void;
  /** The mentor's default video's name ("EduFurther video"); null until it's known. */
  defaultVideo: string | null;
  /** Step 1: the starter session's topics are still the ones it was made with. */
  topicsPreselected?: boolean;
  videoFailed?: boolean;
  onRetryVideo?: () => void;
  onStep: (step: Step) => void;
  onBack: () => void;
  onNext: () => void;
  /** "Publish session", "Save changes" on the last step. */
  finishLabel: string;
  busy: boolean;
  onDeleteQuestion: (index: number) => void;
};

/**
 * Create / edit a session type (Session Types.dc.html, form view,
 * `actions=top`): a sticky bar with Back, the title, "Step N of 4" and the one
 * primary action; the steps; then the step in a card.
 */
export function SessionTypeWizard(p: SessionTypeWizardProps) {
  const headingId = useId();
  const cardRef = useRef<HTMLElement>(null);
  const def = STEPS[p.step - 1]!;
  const next = p.step < 4 ? WIZARD_COPY.continue : p.finishLabel;
  // Step 1's blank required fields (design `stepError`): the message stays until they're filled.
  const step1Gaps = p.step === 1 && step1Missing(p.draft).some((k) => p.errors[k]);
  // Focus follows the step. A try that found gaps goes to the first, in the
  // order they're drawn (`attempt` also rises when Save on Review sends the
  // mentor back); any other step change goes to the new step's heading.
  const { attempt, errors, step } = p;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const last = useRef({ step, attempt });
  // The gap waiting for its step's code to load, and the step it's on.
  const gapWaiting = useRef<{ key: string; step: Step } | null>(null);
  const focusWaitingGap = useCallback(() => {
    const waiting = gapWaiting.current;
    if (!waiting) return;
    // The mentor has moved on (a failed load, then another step): it's stale.
    if (waiting.step !== last.current.step) {
      gapWaiting.current = null;
      return;
    }
    const gap = cardRef.current?.querySelector<HTMLElement>(`[data-gap="${waiting.key}"]`);
    if (!gap) return;
    gapWaiting.current = null;
    // A field takes focus itself; the topics group gives it to its first chip.
    const target = gap.matches('input, textarea, [role="combobox"]')
      ? gap
      : gap.querySelector<HTMLElement>('button:not(:disabled)');
    target?.focus();
  }, []);
  useEffect(() => {
    const was = last.current;
    last.current = { step, attempt };
    const gap = attempt !== was.attempt ? GAP_FIELDS.find((k) => errors[k]) : undefined;
    // The heading first on a new step: the old step's control is gone, and a
    // gap on a step still loading (or failing to) never leaves focus on nothing.
    // The page was just scrolled to the top (useWizardSteps' goTo).
    if (step !== was.step) headingRef.current?.focus({ preventScroll: true });
    gapWaiting.current = gap ? { key: gap, step } : null;
    focusWaitingGap();
    // Only a new attempt or step moves focus, never a fix being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, attempt]);
  return (
    <div className={styles.page}>
      <div className={styles.bar}>
        <div className={styles.barLead}>
          <button
            type="button"
            className={styles.back}
            aria-label={p.step === 1 ? SESSIONS_COPY.backToList : WIZARD_COPY.back}
            onClick={p.onBack}
          >
            <Icon name="arrow_back" size={20} />
          </button>
          <div className={styles.barTitles}>
            <h1 className={styles.title}>{p.title}</h1>
            <span className={styles.stepLine}>{WIZARD_COPY.stepLine(p.step, def.title)}</span>
          </div>
        </div>
        <Button size="large" onClick={p.onNext} busy={p.busy}>
          {next}
        </Button>
      </div>

      {p.formError && <Notice tone="danger">{p.formError}</Notice>}

      <WizardSteps
        label={p.title}
        steps={STEPS.map((s) => s.title)}
        current={p.step}
        reached={p.reached}
        onSelect={(n) => p.onStep(n as Step)}
      />

      <section ref={cardRef} className={styles.card} aria-labelledby={headingId}>
        <div className={styles.cardHead}>
          {p.step === 1 && (
            <IconPicker
              value={p.draft.icon}
              auto={p.autoIcon}
              onChange={(icon) => p.update({ icon })}
            />
          )}
          <div className={styles.cardTitles}>
            <h2 id={headingId} ref={headingRef} tabIndex={-1} className={styles.cardTitle}>
              {def.title}
            </h2>
            <span className={styles.cardDescription}>{def.description}</span>
          </div>
        </div>
        {p.step === 1 && (
          <CoreDetailsStep
            draft={p.draft}
            update={p.update}
            errors={p.errors}
            topics={p.topics}
            topicsPreselected={p.topicsPreselected}
          />
        )}
        {p.step === 2 && (
          <IntakeQuestionsStep
            draft={p.draft}
            update={p.update}
            errors={p.errors}
            onDeleteQuestion={p.onDeleteQuestion}
            onShown={focusWaitingGap}
          />
        )}
        {p.step === 3 && (
          <SchedulingStep
            draft={p.draft}
            update={p.update}
            errors={p.errors}
            defaults={p.defaults}
            defaultsStatus={p.defaultsStatus}
            onRetryDefaults={p.onRetryDefaults}
            weekly={p.weekly}
            onRetryWeekly={p.onRetryWeekly}
            defaultVideo={p.defaultVideo}
            videoFailed={p.videoFailed}
            onRetryVideo={p.onRetryVideo}
            onShown={focusWaitingGap}
          />
        )}
        {p.step === 4 && (
          <ReviewStep
            draft={p.draft}
            topics={p.topics}
            defaults={p.defaultsStatus === 'ready' ? p.defaults : null}
            weeklySummary={p.weekly.status === 'ready' ? p.weekly.summary : null}
            defaultVideo={p.defaultVideo}
            onEdit={p.onStep}
            onShown={focusWaitingGap}
          />
        )}
        {step1Gaps && (
          // Visual; the live region below says it (one mounted with its text is often missed).
          <div className={styles.stepError}>
            <FieldError live={false}>{DETAILS_COPY.stepError}</FieldError>
          </div>
        )}
      </section>
      <LiveRegion
        message={step1Gaps && p.attempt ? { text: DETAILS_COPY.stepError, id: p.attempt } : null}
      />
    </div>
  );
}
