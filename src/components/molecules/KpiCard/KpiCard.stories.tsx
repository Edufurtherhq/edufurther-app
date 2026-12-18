import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { KpiCard } from './KpiCard';

const meta: Meta<typeof KpiCard> = { title: 'Molecules/KpiCard', component: KpiCard };
export default meta;
type Story = StoryObj;

export const KpiCards: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: 16,
        maxWidth: 760,
      }}
    >
      <KpiCard
        label="Sessions held"
        value="12"
        trend={{ text: '+2 this month', icon: 'trending_up', tone: 'positive' }}
      />
      <KpiCard label="Mentors met" value="8" link={{ label: 'View mentors', onClick: fn() }} />
      <KpiCard
        label="Mentoring time"
        value="540"
        unit="min"
        trend={{ text: '+90 min this month', icon: 'trending_up', tone: 'positive' }}
      />
      <KpiCard
        label="Missed sessions"
        value="0"
        trend={{ text: 'None in the last 90 days', icon: 'check_circle', tone: 'positive' }}
      />
      <KpiCard label="Mentoring time" value={null} />
      <KpiCard
        label="Missed · 90 days"
        value="1"
        valueTone="warning"
        link={{ label: 'View missed', href: '/bookings?tab=history&filter=missed' }}
      />
      <KpiCard
        label="Missed · 90 days"
        value="2"
        valueTone="danger"
        link={{ label: 'View missed', href: '/bookings?tab=history&filter=missed' }}
      />
    </div>
  ),
};

/** Admin.dc.html summary cards: each one is a button that opens its tab. */
export const SummaryButtons: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: 16,
        maxWidth: 760,
      }}
    >
      <KpiCard
        size="lg"
        label="Applications waiting"
        value="4"
        valueTone="danger"
        note="Longest wait 7 days"
        onClick={fn()}
        ariaLabel="Applications waiting: 4. Open Applications"
      />
      <KpiCard
        size="lg"
        label="Approved mentors"
        value="6"
        note="Average show-up 84%"
        onClick={fn()}
        ariaLabel="Approved mentors: 6. Open Approved"
      />
      <KpiCard
        size="lg"
        label="At risk"
        value="0"
        note="Show-up rate under 50%"
        onClick={fn()}
        ariaLabel="At risk: 0. Open Approved"
      />
    </div>
  ),
};

/** Admin Sessions' status tiles: toggles that filter the list; one is on. */
export const PressedToggles: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        gap: 12,
        maxWidth: 760,
      }}
    >
      <KpiCard
        size="sm"
        label="Awaiting approval"
        value="3"
        note="3 expire within 2 h"
        noteTone="warning"
        onClick={fn()}
        ariaLabel="Awaiting approval: 3. 3 expire within 2 h"
        pressed={false}
      />
      <KpiCard
        size="sm"
        label="Upcoming"
        value="12"
        note="5 today"
        onClick={fn()}
        ariaLabel="Upcoming: 12. 5 today"
        pressed
      />
      <KpiCard
        size="sm"
        label="Completed"
        value="140"
        onClick={fn()}
        ariaLabel="Completed: 140"
        pressed={false}
      />
      <KpiCard
        size="sm"
        label="No-show"
        value="9"
        onClick={fn()}
        ariaLabel="No-show: 9"
        pressed={false}
      />
    </div>
  ),
};
