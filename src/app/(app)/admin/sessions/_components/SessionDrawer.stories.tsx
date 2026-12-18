import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { SessionDrawer } from './SessionDrawer';
import { NOW, ZONE, awaitingDetail, completedDetail, noShowDetail } from './sessionTestFixtures';

const noShow = noShowDetail();

/** One session's drawer (Option B): header, people, and the two lanes. */
const meta: Meta<typeof SessionDrawer> = {
  title: 'Screens/Admin sessions/Drawer',
  component: SessionDrawer,
  args: {
    row: noShow,
    detail: noShow,
    detailStatus: 'ready',
    onRetry: fn(),
    zone: ZONE,
    now: NOW,
    onClose: fn(),
  },
};
export default meta;
type Story = StoryObj<typeof SessionDrawer>;

/** The mentor moved it, never pressed Join, then gave a reason; they're in London. */
export const NoShowMovedWithReason: Story = {};
export const Completed: Story = {
  args: { row: completedDetail(), detail: completedDetail() },
};
export const AwaitingApproval: Story = {
  args: { row: awaitingDetail(), detail: awaitingDetail() },
};
export const TypeRemoved: Story = {
  args: {
    row: { ...completedDetail(), typeName: null },
    detail: { ...completedDetail(), typeName: null },
  },
};
export const Loading: Story = { args: { detail: undefined, detailStatus: 'loading' } };
export const Error: Story = { args: { detail: undefined, detailStatus: 'error' } };
export const Phone: Story = { globals: { viewport: { value: 'mobile2', isRotated: false } } };
