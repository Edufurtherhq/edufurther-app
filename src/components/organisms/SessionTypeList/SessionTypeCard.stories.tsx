import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from '@/components/atoms/Button/Button';
import { BOOK_SESSION, SessionTypeCard, SessionTypeCardFoot } from './SessionTypeCard';

const meta: Meta<typeof SessionTypeCard> = {
  title: 'Organisms/SessionTypeCard',
  component: SessionTypeCard,
};
export default meta;
type Story = StoryObj;

const session = {
  name: 'SOP draft review',
  description:
    'We’ll work through your statement of purpose together. You’ll leave with a prioritized revision list.',
  category: 'Document preparation',
  stage: 'Preparing documents',
  durationMin: 60,
  requiresConfirmation: true,
};

/** The profile's card, with its next free time and Book. */
export const OnTheProfile: Story = {
  render: () => (
    <ul style={{ listStyle: 'none', padding: 0, maxWidth: 360 }}>
      <SessionTypeCard
        session={session}
        footer={
          <SessionTypeCardFoot next="Free tomorrow">
            <Button variant="secondary-outlined">{BOOK_SESSION}</Button>
          </SessionTypeCardFoot>
        }
      />
    </ul>
  ),
};

/** The wizard's step-4 preview: the same card, its Book a picture (inert). */
export const Preview: Story = {
  render: () => (
    <div style={{ maxWidth: 320 }}>
      <SessionTypeCard
        as="div"
        nameAs="span"
        session={{ ...session, requiresConfirmation: undefined }}
        footer={
          <SessionTypeCardFoot inert>
            <Button variant="secondary-outlined">{BOOK_SESSION}</Button>
          </SessionTypeCardFoot>
        }
      />
    </div>
  ),
};
