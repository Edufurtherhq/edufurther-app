import { render, screen, within } from '@testing-library/react';
import { blankDraft } from '@/lib/utils/sessionTypeDraft';
import { ReviewStep } from './ReviewStep';

const topics = [
  { slug: 'sop', label: 'Document preparation' },
  { slug: 'visa', label: 'Visa and interview' },
];

const step = (patch: Partial<ReturnType<typeof blankDraft>> = {}) =>
  render(
    <ReviewStep
      draft={{ ...blankDraft(), ...patch }}
      topics={topics}
      defaults={null}
      weeklySummary={null}
      defaultVideo={null}
      onEdit={vi.fn()}
    />,
  );

describe('ReviewStep preview', () => {
  it('draws the profile’s session card: category, Free, length, stage and booking mode', () => {
    step({
      name: 'SOP draft review',
      description: 'We work through your statement.',
      topics: ['sop', 'visa'],
      stages: ['applying'],
      rules: 'custom',
      durationMin: 45,
      approval: 'on',
    });
    const card = within(screen.getByRole('complementary', { name: 'How mentees see it' }));
    expect(card.getByText('Document preparation')).toBeInTheDocument();
    expect(card.getByText('Free')).toBeInTheDocument();
    expect(card.getByText('SOP draft review')).toBeInTheDocument();
    expect(card.getByText('45 min')).toBeInTheDocument();
    expect(card.getByText('Applying')).toBeInTheDocument();
    expect(card.getByRole('img', { name: /^Request to book/ })).toBeInTheDocument();
  });

  it('its Book is a picture: drawn, but never a control', () => {
    step();
    const aside = screen.getByRole('complementary', { name: 'How mentees see it' });
    expect(within(aside).getByText('Untitled session')).toBeInTheDocument();
    // jsdom doesn't apply `inert`; a browser takes the foot out of focus and the a11y tree.
    const foot = aside.querySelector('[inert]');
    expect(foot).toContainElement(screen.getByRole('button', { name: 'Book session' }));
  });

  it('no length or booking mode until the mentor’s defaults load', () => {
    step({ name: 'Chat' });
    const aside = screen.getByRole('complementary', { name: 'How mentees see it' });
    expect(within(aside).queryByText(/ min$/)).toBeNull();
    expect(within(aside).queryByRole('img')).toBeNull();
  });
});
