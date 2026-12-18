import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { SessionStatusTiles } from './SessionStatusTiles';
import { counts } from './sessionTestFixtures';

/** Admin Sessions' eight status tiles (Option B): toggles that filter the table. */
const meta: Meta<typeof SessionStatusTiles> = {
  title: 'Screens/Admin sessions/Status tiles',
  component: SessionStatusTiles,
  args: {
    counts,
    notes: {
      pending: { text: '3 expire within 2 h', tone: 'warning' },
      confirmed: { text: '5 today' },
    },
    selected: null,
    onSelect: fn(),
  },
};
export default meta;
type Story = StoryObj<typeof SessionStatusTiles>;

export const All: Story = {};
export const Filtered: Story = { args: { selected: 'noShow' } };
export const Loading: Story = { args: { counts: null, loading: true } };
/** Phones: one row that scrolls sideways. */
export const Phone: Story = { globals: { viewport: { value: 'mobile2', isRotated: false } } };
