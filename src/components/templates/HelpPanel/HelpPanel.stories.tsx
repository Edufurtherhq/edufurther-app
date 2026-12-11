import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { HelpPanel } from './HelpPanel';

/** "How this works" (Help.dc.html `panel`): a Help article over another screen. */
const meta = {
  title: 'Templates/Help panel',
  component: HelpPanel,
  parameters: { layout: 'fullscreen' },
  args: {
    status: 'ready',
    article: {
      key: 'gcal',
      title: 'Connect Google Calendar',
      lead: 'Your busy times block your hours, so nobody books over them.',
      body: [
        {
          kind: 'html',
          html: '<ol><li>Open Integrations.</li><li>Press Connect on Google Calendar.</li><li>Pick the calendars to check.</li></ol>',
        },
      ],
      related: [{ key: 'hours', title: 'Set your weekly hours', href: '/help/articles/hours' }],
    },
    fullHref: '/help/articles/gcal',
    contact: { href: 'mailto:team@example.com', newTab: false },
    onClose: fn(),
    onRetry: fn(),
  },
} satisfies Meta<typeof HelpPanel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Content: Story = {};
export const Loading: Story = { args: { status: 'loading', article: undefined } };
export const Error: Story = { args: { status: 'error', article: undefined } };
export const NotFound: Story = { args: { status: 'notFound', article: undefined } };
