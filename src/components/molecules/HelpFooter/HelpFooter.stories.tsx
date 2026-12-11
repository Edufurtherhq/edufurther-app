import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { HelpFooter } from './HelpFooter';

/** HelpFooter.dc.html: the other two Help pages, then Message the team. */
const meta: Meta<typeof HelpFooter> = {
  title: 'Molecules/HelpFooter',
  component: HelpFooter,
  parameters: { layout: 'padded' },
  args: { contact: { href: 'https://cal.example/team-call', newTab: true } },
};
export default meta;
type Story = StoryObj<typeof HelpFooter>;

export const OnHelpCentre: Story = { args: { current: 'help' } };
export const OnFeatureRequests: Story = { args: { current: 'requests' } };
export const MentorMail: Story = {
  args: { current: 'whatsnew', contact: { href: 'mailto:support@example.org', newTab: false } },
};
