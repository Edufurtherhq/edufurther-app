import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { CopyLinkButton } from './CopyLinkButton';

const meta: Meta<typeof CopyLinkButton> = {
  title: 'Molecules/CopyLinkButton',
  component: CopyLinkButton,
};
export default meta;
type Story = StoryObj;

export const CopyShareLink: Story = {
  render: () => (
    <div style={{ paddingTop: 48 }}>
      <CopyLinkButton
        label="Copy share link for SOP draft review"
        text="https://edufurther.com/mentors/m1?book=st1"
      />
    </div>
  ),
};

/** Any text, with its own words: Admin Sessions copies a session ID. */
export const CopySessionId: Story = {
  render: () => (
    <div style={{ paddingTop: 48 }}>
      <CopyLinkButton
        label="Copy session ID"
        text="3f2a9b1c-5d4e-4f60-8a7b-1c2d3e4f5a6b"
        icon="content_copy"
        title="Copy session ID"
        copiedText="Session ID copied"
      />
    </div>
  ),
};

/** The owner's session card footer (Mentor Profile.dc.html): visible, Edit, Delete. */
