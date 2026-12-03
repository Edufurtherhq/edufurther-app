import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { draftFromTemplate, type Draft, type FieldErrors } from '@/lib/utils/sessionTypeDraft';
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

function Harness({
  step: start = 1,
  attempt = 0,
  errors = {},
}: {
  step?: Step;
  attempt?: number;
  errors?: FieldErrors;
}) {
  const [d, setD] = useState<Draft>(draftFromTemplate(SESSION_TEMPLATES[0]!));
  const [step, setStep] = useState<Step>(start);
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
      onNext={() => setStep((x) => (x < 4 ? ((x + 1) as Step) : x))}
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

  it('a refused try sends focus to its gap once that step has loaded', async () => {
    const { rerender } = render(<Harness step={1} />);
    rerender(<Harness key="gap" step={3} attempt={0} />);
    // Mounted at step 3 (a fresh harness), then a try finds the Video gap.
    rerender(
      <Harness
        key="gap"
        step={3}
        attempt={1}
        errors={{ venue: 'Choose where the call happens.' }}
      />,
    );
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Video' })).toHaveFocus(), {
      timeout: 5000,
    });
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
