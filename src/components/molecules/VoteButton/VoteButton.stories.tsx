import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { VoteButton } from './VoteButton';

/** Feature requests.dc.html: the vote toggle on a row (md) and a request's page (lg). */
const meta: Meta<typeof VoteButton> = {
  title: 'Molecules/VoteButton',
  component: VoteButton,
  parameters: { layout: 'centered' },
  args: { votes: 17, voted: false, title: 'Remind me by WhatsApp', onToggle: fn() },
};
export default meta;
type Story = StoryObj<typeof VoteButton>;

export const NotVoted: Story = {};
export const Voted: Story = { args: { voted: true, votes: 18 } };
export const OnRequestPage: Story = { args: { size: 'lg' } };
export const Closed: Story = { args: { disabled: true } };
