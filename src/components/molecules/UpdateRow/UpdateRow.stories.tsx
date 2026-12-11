import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { UpdateRow } from './UpdateRow';

const meta: Meta<typeof UpdateRow> = { title: 'Molecules/UpdateRow', component: UpdateRow };
export default meta;
type Story = StoryObj;

/** Whats new.dc.html Latest updates: the page draws the card around the list. */
export const Updates: Story = {
  render: () => (
    <ul
      style={{
        listStyle: 'none',
        margin: 0,
        padding: 0,
        maxWidth: 720,
        border: '1px solid var(--ink-200)',
        borderRadius: 'var(--radius-2xl)',
        overflow: 'hidden',
      }}
    >
      <UpdateRow
        dateLabel="Dec 3"
        dateTime="2026-12-03T09:00:00Z"
        tone="progress"
        tagLabel="New"
        title="Unread chats on Messages"
        summary="The Messages badge now counts chats with something new, not every single message."
        newForYou
      />
      <UpdateRow
        dateLabel="Dec 1"
        dateTime="2026-12-01T09:00:00Z"
        tone="success"
        tagLabel="Improved"
        title="Faster pages"
        summary="Pages open faster, most of all on phones."
      />
      <UpdateRow
        dateLabel="Nov 21"
        dateTime="2026-11-21T09:00:00Z"
        tone="pending"
        tagLabel="Fixed"
        title="Times in your time zone"
        summary="Some booking emails showed the wrong time zone. They now match the app."
      />
    </ul>
  ),
};
