import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn, userEvent, within } from 'storybook/test';
import { sampleMentor } from '@/lib/utils/mentorTestFixtures';
import { MentorCard } from './MentorCard';

const meta: Meta = { title: 'Organisms/MentorCard topics' };
export default meta;
type Story = StoryObj;

const topics = [
  { slug: 'school-selection', label: 'School selection' },
  { slug: 'program-selection', label: 'Program selection' },
  { slug: 'document-preparation', label: 'Document preparation' },
  { slug: 'scholarships-financial-aid', label: 'Scholarships' },
  { slug: 'test-preparation', label: 'Test preparation' },
];

/** "+2" open: every area in the shared panel, as wide as the card. */
export const Open: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 320px)', gap: 24 }}>
      <MentorCard mentor={sampleMentor({ topics })} onBook={fn()} timeZone="UTC" />
      <MentorCard mentor={sampleMentor({ id: 'm2', topics })} onBook={fn()} timeZone="UTC" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [more] = within(canvasElement).getAllByRole('button', { name: /show all/ });
    await userEvent.click(more!);
  },
};
