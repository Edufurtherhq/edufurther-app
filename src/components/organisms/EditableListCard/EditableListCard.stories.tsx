import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { EditableListCard } from './EditableListCard';

/**
 * The Settings card for what someone has added (Mentee Settings.dc.html
 * `isMEdu`, Mentor Settings.dc.html `awardRows`). EducationList and
 * AwardList are its wrappers.
 */
const meta: Meta<typeof EditableListCard> = {
  title: 'Organisms/Editable list card',
  component: EditableListCard,
  args: {
    status: 'ready',
    icon: 'school',
    tone: 'blue',
    illustration: 'forms',
    copy: {
      title: 'Education',
      sub: 'Where you’ve studied or are studying now.',
      add: 'Add education',
      emptyTitle: 'Add your education',
      emptyBody: 'Your degree and school help us match you with mentors who took the same path.',
      loading: 'Loading your education',
      loadError: 'We couldn’t load this.',
      loadErrorBody: 'Check your connection and try again.',
      retry: 'Try again',
      edit: (t: string) => `Edit ${t}`,
      remove: (t: string) => `Delete ${t}`,
    },
    rows: [
      { id: 'e1', title: 'MSc, Public Health', meta: 'University College London · 2023 – 2024' },
      { id: 'e2', title: 'BSc, Microbiology', meta: 'University of Lagos · 2018 – 2022' },
    ],
    onAdd: fn(),
    onEdit: fn(),
    onDelete: fn(),
    onRetry: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 760, fontFamily: 'var(--font-ui)', color: 'var(--ink-900)' }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof EditableListCard>;

export const Filled: Story = {};

export const Empty: Story = { args: { rows: [] } };

export const Loading: Story = { args: { status: 'loading', rows: [] } };

export const LoadFailed: Story = { args: { status: 'error', rows: [] } };

export const Retrying: Story = { args: { status: 'error', rows: [], retrying: true } };
