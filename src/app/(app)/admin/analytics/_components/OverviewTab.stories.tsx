import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { toOverview } from '@/lib/api/data/adminAnalytics';
import { mockSection, mockWindow } from '@/lib/api/mock/adminAnalytics';
import { OverviewTab } from './OverviewTab';

const data = (compare: boolean) =>
  toOverview(mockSection('overview', mockWindow({ compare: String(compare) })!, false));

const meta: Meta<typeof OverviewTab> = {
  title: 'Admin/Analytics/OverviewTab',
  component: OverviewTab,
  args: { windowLabel: 'Last 30 days', onOpen: fn(), onShow: fn(), onRole: fn() },
};
export default meta;
type Story = StoryObj<typeof OverviewTab>;

/** Compare on: every sub-track, active members included, with its change. */
export const Compare: Story = { args: { data: data(true), compare: true } };

/** Show: Active members (owner pick B): weekly active as the headline, the trend, the split by role. */
export const ActiveMembers: Story = { args: { data: data(true), compare: true, show: 'active' } };

/** Active members filtered to mentors: every figure, the words and the trend follow; no split line. */
export const ActiveMentors: Story = {
  args: { data: data(true), compare: true, show: 'active', role: 'mentor' },
};

/** The first week (every trend point a gap): the empty pattern says when the trend starts. */
export const ActiveFirstWeek: Story = {
  args: {
    compare: false,
    show: 'active',
    data: (() => {
      const d = data(false);
      return {
        ...d,
        to: '2026-11-12',
        activeMembers: {
          ...d.activeMembers,
          historyFrom: '2026-11-13',
          series: d.activeMembers.series!.map((p) => ({
            ...p,
            value: null,
            previous: null,
            byRole: null,
          })),
        },
      };
    })(),
  },
};

/** Compare off: values only. */
export const NoCompare: Story = { args: { data: data(false), compare: false } };

/** A 2027 quarter: minutes against target, the line where we should be by now. */
const targets = (delivered: number) => {
  const d = data(true);
  const onPace = delivered >= 5600;
  const t = { delivered, expectedByNow: 5600, onPace };
  return {
    ...d,
    minutes: {
      ...d.minutes!,
      quarter: { ...t, label: '2027-Q1', first: '2027-01-01', last: '2027-03-31', target: 8000 },
      year: { ...t, year: 2027, target: 100000 },
    },
  };
};

/** Minutes on pace against the 2027 targets. */
export const MinutesOnPace: Story = { args: { data: targets(6000), compare: true } };

/** Minutes behind pace: the words and how far short, never colour alone. */
export const MinutesBehind: Story = { args: { data: targets(5100), compare: true } };

/** A response from before minutes shipped: completed sessions lead, three sub-tracks. */
export const WithoutMinutes: Story = {
  args: { data: { ...data(true), minutes: null }, compare: true },
};
