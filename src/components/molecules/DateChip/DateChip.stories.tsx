import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { DateChip } from './DateChip';

const meta: Meta<typeof DateChip> = {
  title: 'Molecules/DateChip',
  component: DateChip,
  args: { iso: '2026-10-04T12:00:00Z', timeZone: 'Africa/Lagos' },
};
export default meta;
type Story = StoryObj<typeof DateChip>;

export const Default: Story = {};

/** A two-digit day keeps the 56px width. */
export const TwoDigitDay: Story = { args: { iso: '2026-09-28T12:00:00Z' } };

/** Bookings.dc.html booking row: weekday over day, decorative (the row says the date). */
export const BookingsRow: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
      <DateChip iso="2026-10-04T16:00:00Z" timeZone="Africa/Lagos" look="bookings" decorative />
      <DateChip iso="2026-12-25T09:00:00Z" timeZone="Africa/Lagos" look="bookings" decorative />
      {/* The same instant, two zones, two days. */}
      <DateChip iso="2026-10-04T23:30:00Z" timeZone="Pacific/Auckland" look="bookings" decorative />
    </div>
  ),
};
