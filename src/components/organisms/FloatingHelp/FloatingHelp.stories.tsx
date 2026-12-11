import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { FloatingHelp } from './FloatingHelp';

const nudge = {
  show: true,
  title: 'Not sure which mentor to choose?',
  label: 'Talk to us',
  sheetLabel: 'Book a free call',
  body: 'Book a free 15-min call with our team and we’ll suggest mentors who fit. No credit used.',
  external: true,
  onAction: fn(),
} satisfies ComponentProps<typeof FloatingHelp>;

const meta = {
  title: 'Organisms/FloatingHelp',
  component: FloatingHelp,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof FloatingHelp>;
export default meta;

type Story = StoryObj<typeof FloatingHelp>;

/** The resting pill (bottom-right). Dismiss collapses it to a corner icon. */
export const Pill: Story = { args: nudge };

/** Hidden — e.g. the booking URL isn't configured, so there's no dead control. */
export const Hidden: Story = { args: { ...nudge, show: false } };

/** `menu` (FloatingHelp.dc.html): the corner Help button, a mentee's items. */
export const HelpMenu: Story = {
  args: {
    show: true,
    menu: [
      { key: 'search', label: 'Search help', icon: 'search', href: '/help' },
      { key: 'request', label: 'Request a feature', icon: 'how_to_vote', href: '/help/requests' },
      {
        key: 'call',
        label: 'Talk to our team',
        icon: 'support_agent',
        href: 'https://cal.com',
        external: true,
      },
    ],
  },
};
