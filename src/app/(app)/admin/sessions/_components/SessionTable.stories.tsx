import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { SESSION_TABLE } from '@/lib/copy/adminSessions';
import { AdminTableSkeleton } from '../../_components/AdminTable';
import { SessionTable } from './SessionTable';
import { NOW, ZONE, rowsByStatus } from './sessionTestFixtures';

const rows = rowsByStatus();
const only = (s: (typeof rows)[number]['status']) => rows.filter((r) => r.status === s);

/**
 * The Admin Sessions table (Option B). The screen owns the empty and error
 * cards; the table draws content, and the shared admin skeleton stands in
 * while it loads.
 */
const meta: Meta<typeof SessionTable> = {
  title: 'Screens/Admin sessions/Table',
  component: SessionTable,
  args: {
    rows,
    statusFilter: null,
    zone: ZONE,
    now: NOW,
    openId: null,
    onOpen: fn(),
    rowRef: () => () => {},
  },
};
export default meta;
type Story = StoryObj<typeof SessionTable>;

/** Every status, the last column in each row's own words; a long name; a removed type. */
export const AllStatuses: Story = {};
export const OpenRow: Story = { args: { openId: rows[3]!.id } };
export const AwaitingApproval: Story = {
  args: { statusFilter: 'pending', rows: only('pending') },
};
export const Upcoming: Story = { args: { statusFilter: 'confirmed', rows: only('confirmed') } };
export const Completed: Story = { args: { statusFilter: 'completed', rows: only('completed') } };
export const NoShow: Story = { args: { statusFilter: 'noShow', rows: only('noShow') } };
export const Expired: Story = { args: { statusFilter: 'expired', rows: only('expired') } };
export const Canceled: Story = { args: { statusFilter: 'cancelled', rows: only('cancelled') } };
export const Declined: Story = { args: { statusFilter: 'declined', rows: only('declined') } };
export const Withdrawn: Story = { args: { statusFilter: 'withdrawn', rows: only('withdrawn') } };
export const Phone: Story = { globals: { viewport: { value: 'mobile2', isRotated: false } } };
export const Loading: Story = {
  render: () => <AdminTableSkeleton label={SESSION_TABLE.loading} />,
};
