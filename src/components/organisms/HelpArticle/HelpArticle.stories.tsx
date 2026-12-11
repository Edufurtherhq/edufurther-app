import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { HelpArticle, type HelpArticleBlock } from './HelpArticle';

const STEPS: HelpArticleBlock = {
  kind: 'html',
  html:
    '<ol><li>Open a mentor’s profile from Explore and choose Book.</li>' +
    '<li>Pick a session type, then a time that suits you. Times show in your time zone.</li>' +
    '<li>Add your topic and a short description so your mentor can prepare.</li>' +
    '<li>Choose Request session. It shows under Bookings as Pending until your mentor accepts.</li></ol>' +
    '<blockquote><p><strong>Good to know</strong></p><p>If your mentor doesn’t answer in time, the request expires and your credit comes back.</p></blockquote>',
};
const VIDEO: HelpArticleBlock = {
  kind: 'video',
  length: '0:48',
  player: () => <div style={{ color: 'white', padding: 16 }}>The player</div>,
};

/** HelpArticle.dc.html: steps, Good to know, Was this helpful? and Related; with and without a video. */
const meta: Meta<typeof HelpArticle> = {
  title: 'Organisms/HelpArticle',
  component: HelpArticle,
  parameters: { layout: 'padded' },
  decorators: [(Story) => <div style={{ maxWidth: 720 }}>{Story()}</div>],
  args: {
    title: 'Book a session',
    lead: 'Pick a mentor, choose a time and tell them what you need help with.',
    body: [STEPS],
    related: [
      { key: 'change', title: 'Change or cancel a booking', href: '/help/articles/change' },
      { key: 'join', title: 'Join a session', href: '/help/articles/join' },
    ],
    contact: { href: 'https://cal.example/team-call', newTab: true },
  },
};
export default meta;
type Story = StoryObj<typeof HelpArticle>;

export const WithVideo: Story = { args: { body: [VIDEO, STEPS] } };
export const StepsOnly: Story = {};
export const InPanel: Story = { args: { showLead: true } };
