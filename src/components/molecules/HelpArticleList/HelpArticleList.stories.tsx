import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { HelpArticleList, type HelpArticleLinkItem } from './HelpArticleList';

/** Help.dc.html's three article lists: Popular, a topic's articles, and search results. */
const meta: Meta<typeof HelpArticleList> = {
  title: 'Molecules/HelpArticleList',
  component: HelpArticleList,
  parameters: { layout: 'padded' },
};
export default meta;
type Story = StoryObj<typeof HelpArticleList>;

const items: HelpArticleLinkItem[] = [
  {
    key: 'book',
    title: 'Book a session',
    href: '/help/articles/book',
    hasVideo: true,
    section: 'Booking a session',
  },
  {
    key: 'credits',
    title: 'How credits work',
    href: '/help/articles/credits',
    hasVideo: false,
    section: 'Credits',
  },
  {
    key: 'join',
    title: 'Join a session',
    href: '/help/articles/join',
    hasVideo: true,
    section: 'Sessions',
  },
  {
    key: 'long',
    title: 'Change or cancel a booking, and when your credit comes back to your account',
    href: '/help/articles/long',
    hasVideo: false,
    section: 'Booking a session',
  },
];

export const Popular: Story = { args: { items, variant: 'popular' } };
export const Topic: Story = { args: { items, variant: 'topic' } };
export const Results: Story = { args: { items, variant: 'result' } };
