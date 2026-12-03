import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
  draftFromTemplate,
  stepOf,
  type Draft,
  type FieldErrors,
  type FieldKey,
} from '@/lib/utils/sessionTypeDraft';
import { SESSION_TEMPLATES } from '@/lib/utils/sessionTemplates';
import { SessionTypeWizard, type Step } from './SessionTypeWizard';

// The real next/dynamic, as the app router bundles it (vitest.setup makes it
// eager everywhere else): steps 2–4 load apart, and these tests watch that
// load. Each step's code loads once per file, so the order of the tests matters:
// the first to open a step is the one that sees it load.
vi.mock('next/dynamic', async () => {
  const mod = (await import('next/dist/shared/lib/app-dynamic')) as { default: unknown };
  return { default: mod.default };
});

const TOPICS = [{ slug: 'document-preparation', label: 'Document preparation', id: 'o4' }];
const WEEKLY = { status: 'ready' as const, summary: 'Mon 5 pm–8 pm', timeZone: 'Africa/Lagos' };

const VENUE_GAP: FieldErrors = { venue: 'Choose where the call happens.' };

/**
 * The wizard as the form drives it. `refuse`: what the last step's Save finds
 * wrong; like useWizardSteps' showErrors, the errors, the attempt and the step
 * of the first all change in one render.
 */
function Harness({ step: start = 1, refuse }: { step?: Step; refuse?: FieldErrors }) {
  const [d, setD] = useState<Draft>(draftFromTemplate(SESSION_TEMPLATES[0]!));
  const [step, setStep] = useState<Step>(start);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [attempt, setAttempt] = useState(0);
  const onNext = () => {
    if (step < 4) return setStep((step + 1) as Step);
    const first = refuse && (Object.keys(refuse)[0] as FieldKey | undefined);
    if (!first) return;
    setErrors(refuse);
    setAttempt((n) => n + 1);
    setStep(stepOf(first));
  };
  return (
    <SessionTypeWizard
      title="Create a session"
      step={step}
      reached={4}
      draft={d}
      update={(p) => setD((x) => ({ ...x, ...p }))}
      errors={errors}
      attempt={attempt}
      topics={TOPICS}
      autoIcon="edit_document"
      defaults={null}
      defaultsStatus="loading"
      onRetryDefaults={vi.fn()}
      weekly={WEEKLY}
      onRetryWeekly={vi.fn()}
      defaultVideo="EduFurther video"
      onStep={setStep}
      onBack={() => setStep((x) => (x > 1 ? ((x - 1) as Step) : x))}
      onNext={onNext}
      finishLabel="Publish session"
      busy={false}
      onDeleteQuestion={vi.fn()}
    />
  );
}

const heading = (name: string) => screen.getByRole('heading', { level: 2, name });

describe('SessionTypeWizard: steps 2–4 load apart', () => {
  it('Continue: the card holds a sized placeholder while the step loads, focus is on its heading', async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness />);
    // The first render moves no focus.
    expect(document.body).toHaveFocus();
    // First paint is step 1 alone: no placeholder, nothing loading.
    expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(heading('Prepare for session')).toHaveFocus();
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: /Add (a )?question/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull();
    // The step's code arriving doesn't move focus.
    expect(heading('Prepare for session')).toHaveFocus();
  });

  it('a refused Save on Review, step 3 not loaded yet: the heading at once, the gap once it loads', async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness step={4} refuse={VENUE_GAP} />);
    expect(document.body).toHaveFocus();
    // Review's own code in first, so only step 3's load is watched.
    await waitFor(() => expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull(), {
      timeout: 5000,
    });
    await user.click(screen.getByRole('button', { name: 'Publish session' }));
    // Never on nothing while the step's code loads (or if it fails to).
    expect(heading('Set booking rules')).toHaveFocus();
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Video' })).toHaveFocus(), {
      timeout: 5000,
    });
  });

  it('the same refused Save with step 3 already loaded: straight to the gap', async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness step={4} refuse={VENUE_GAP} />);
    await user.click(screen.getByRole('button', { name: 'Publish session' }));
    // Already loaded: no placeholder once the click settles (the one-frame flash
    // lazyPart now avoids is only visible in a browser: checked there).
    expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull();
    expect(screen.getByRole('combobox', { name: 'Video' })).toHaveFocus();
  });

  it('Back, and a step picked from the list, move focus to that step’s heading', async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness step={4} />);
    await screen.findByRole('heading', { level: 2, name: 'Review and publish' });
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(heading('Set booking rules')).toHaveFocus();
    await user.click(screen.getByRole('button', { name: /^Define your session/ }));
    expect(heading('Define your session')).toHaveFocus();
  });
});
