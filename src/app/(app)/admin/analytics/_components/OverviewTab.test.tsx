import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toOverview, type Minutes, type Overview } from '@/lib/api/data/adminAnalytics';
import { mockSection, mockWindow } from '@/lib/api/mock/adminAnalytics';
import { formatDay } from '@/lib/utils/format';
import { isOverviewEmpty, OverviewTab, type OverviewRole, type OverviewShow } from './OverviewTab';

const data = (compare = true): Overview =>
  toOverview(mockSection('overview', mockWindow({ compare: String(compare) })!, false));
/** A response from before minutes shipped: the card falls back to completed sessions. */
const noMinutes = (d: Overview): Overview => ({ ...d, minutes: null });

/** 2027 sample: Q1, 70% of the way through, 5,600 minutes expected by now. */
const q1 = (delivered: number): Minutes => {
  const onPace = delivered >= 5600;
  return {
    delivered: { value: delivered, previous: 4000 },
    series: [],
    quarter: {
      label: '2027-Q1',
      first: '2027-01-01',
      last: '2027-03-31',
      target: 8000,
      delivered,
      expectedByNow: 5600,
      onPace,
    },
    year: { year: 2027, target: 100000, delivered, expectedByNow: 5600, onPace },
  };
};
/** The 2027 sample seen on 10 Feb 2027 (the window ends then), or later with `today`. */
const withMinutes = (m: Minutes, today = '2027-02-10'): Overview => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${today}T12:00:00Z`));
  const d = data();
  return { ...d, to: '2027-02-10', minutes: { ...m, series: d.minutes!.series } };
};

const show = (
  d: Overview,
  compare = true,
  onOpen = vi.fn(),
  view: OverviewShow = 'northStar',
  onShow = vi.fn(),
  role: OverviewRole = 'all',
  onRole = vi.fn(),
) =>
  render(
    <OverviewTab
      data={d}
      compare={compare}
      windowLabel="Last 30 days"
      show={view}
      onShow={onShow}
      role={role}
      onRole={onRole}
      onOpen={onOpen}
    />,
  );

describe('OverviewTab', () => {
  afterEach(() => vi.useRealTimers());

  it('without minutes: completed sessions lead, with their change, the previous period and the trend', () => {
    const { container } = show(noMinutes(data()));
    const ns = screen.getByRole('region', { name: 'Platform North Star' });
    expect(
      within(ns).getByRole('heading', { level: 2, name: /Completed sessions/ }),
    ).toBeInTheDocument();
    expect(within(ns).getByText('214')).toBeInTheDocument();
    // 214 vs 191: up 12.0%, good.
    expect(within(ns).getByText('+12.0%')).toBeInTheDocument();
    expect(within(ns).getByText('vs 191 the period before')).toBeInTheDocument();
    expect(
      within(ns).getByRole('img', { name: /^Completed sessions per week, last 30 days/ }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('svg path')).not.toHaveLength(0);
    expect(within(ns).getByText('Previous period')).toBeInTheDocument();
    expect(within(ns).getByText('Sessions per active mentee').nextSibling).toHaveTextContent(
      '1.31',
    );
  });

  it('North Star view without minutes: three sub-tracks, no targets, no active members, no note', () => {
    show(noMinutes(data()));
    const ns = screen.getByRole('region', { name: 'Platform North Star' });
    expect(within(ns).getByText('Unique mentees served')).toBeInTheDocument();
    expect(within(ns).queryByText('Weekly active members')).toBeNull();
    expect(within(ns).queryByText(/history starts on/)).toBeNull();
    expect(within(ns).queryByText('This quarter')).toBeNull();
    expect(within(ns).queryByText('Sessions')).toBeNull();
  });

  it('with minutes: the card keeps its name, minutes lead, five figures under the trend', () => {
    show(data());
    const ns = screen.getByRole('region', { name: 'Platform North Star' });
    expect(
      within(ns).getByRole('heading', { level: 2, name: /Completed sessions/ }),
    ).toBeInTheDocument();
    // 214 sessions x 52 minutes vs 191 x 51.
    expect(within(ns).getByText('11,128')).toBeInTheDocument();
    expect(within(ns).getByText('minutes')).toBeInTheDocument();
    expect(within(ns).getByText('+14.2%')).toBeInTheDocument();
    expect(within(ns).getByText('vs 9,741 the period before')).toBeInTheDocument();
    expect(
      within(ns).getByRole('img', {
        name: /^Minutes of completed sessions per week, last 30 days/,
      }),
    ).toBeInTheDocument();
    // Ordered by the bets (owner, 17 Dec 2026).
    const labels = [
      'Sessions',
      'Average minutes per session',
      'Mentors who delivered',
      'Unique mentees served',
      'Sessions per active mentee',
    ];
    const shown = within(ns).getAllByText(
      (_, el) => labels.includes(el?.textContent ?? '') && el?.tagName === 'SPAN',
    );
    expect(shown.map((el) => el.textContent)).toEqual(labels);
    expect(within(ns).getByText('Sessions').nextSibling).toHaveTextContent('214');
    expect(within(ns).getByText('Average minutes per session').nextSibling).toHaveTextContent('52');
  });

  it('a year with no targets (2026): the minutes so far and no bar', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T12:00:00Z') });
    const d = data();
    show(d);
    const ns = screen.getByRole('region', { name: 'Platform North Star' });
    expect(within(ns).getByRole('heading', { level: 3, name: 'This quarter' })).toBeInTheDocument();
    expect(within(ns).getByRole('heading', { level: 3, name: 'This year' })).toBeInTheDocument();
    expect(
      within(ns).getAllByText(/minutes delivered\. No target for 2026: targets start in 2027\./),
    ).toHaveLength(2);
    expect(within(ns).queryByRole('img', { name: /of 8,000 minutes/ })).toBeNull();
    expect(within(ns).queryByText('On pace')).toBeNull();
    expect(
      within(ns).getByText('Minutes of completed sessions that started in the period.'),
    ).toBeInTheDocument();
  });

  it('on pace: each bar reads its figures, and the line marks expected by now', () => {
    show(withMinutes(q1(6000)));
    const ns = screen.getByRole('region', { name: 'Platform North Star' });
    expect(within(ns).getByText('Q1 2027 · 1 Jan to 31 Mar')).toBeInTheDocument();
    expect(within(ns).getByText('2027 · 1 Jan to 31 Dec')).toBeInTheDocument();
    const bar = within(ns).getByRole('img', {
      name: '6,000 of 8,000 minutes, 75%. Expected by now 5,600. On pace.',
    });
    expect(bar.querySelector('[title="Expected by now: 5,600"]')).toHaveStyle({ left: '70%' });
    expect(
      within(ns).getByRole('img', {
        name: '6,000 of 100,000 minutes, 6%. Expected by now 5,600. On pace.',
      }),
    ).toBeInTheDocument();
    expect(within(ns).getAllByText('On pace')).toHaveLength(2);
    expect(within(ns).getAllByText('Expected by now: 5,600')).toHaveLength(2);
    expect(
      within(ns).getByText(/The line on each bar is where we should be by now\./),
    ).toBeInTheDocument();
  });

  it('behind pace: says so, with how far short, never by colour alone', () => {
    show(withMinutes(q1(5100)));
    const ns = screen.getByRole('region', { name: 'Platform North Star' });
    expect(within(ns).getAllByText('Behind pace')).toHaveLength(2);
    expect(within(ns).getAllByText('Expected by now: 5,600 (500 short)')).toHaveLength(2);
    expect(within(ns).queryByText('On pace')).toBeNull();
  });

  it('no completed sessions: average minutes per session reads No data, never a division by 0', () => {
    const d = data();
    show({ ...d, northStar: { ...d.northStar, completed: { value: 0, previous: 0 } } });
    const ns = screen.getByRole('region', { name: 'Platform North Star' });
    expect(within(ns).getByText('Average minutes per session').nextSibling).toHaveTextContent(
      'No data',
    );
  });

  it('a window that ended in an earlier quarter names its periods and measures the pace on its last day', () => {
    show(withMinutes(q1(5100), '2027-05-20'));
    const ns = screen.getByRole('region', { name: 'Platform North Star' });
    expect(within(ns).getByRole('heading', { level: 3, name: 'Q1 2027' })).toBeInTheDocument();
    // Still 2027: the year is the current one.
    expect(within(ns).getByRole('heading', { level: 3, name: 'This year' })).toBeInTheDocument();
    expect(within(ns).queryByRole('heading', { name: 'This quarter' })).toBeNull();
    expect(within(ns).getByText('1 Jan to 31 Mar')).toBeInTheDocument();
    expect(within(ns).getAllByText('Expected by 10 Feb: 5,600 (500 short)')).toHaveLength(2);
    expect(within(ns).queryByText(/Expected by now/)).toBeNull();
    expect(within(ns).getByText(/where we should be by 10 Feb\./)).toBeInTheDocument();
  });

  it('a target with no expected-by-now yet: the figures, no bar, never "No target"', () => {
    const m = q1(1200);
    show(withMinutes({ ...m, quarter: { ...m.quarter, expectedByNow: null, onPace: null } }));
    const ns = screen.getByRole('region', { name: 'Platform North Star' });
    expect(within(ns).getAllByText(/of 8,000 minutes/)).toHaveLength(1);
    expect(within(ns).queryByRole('img', { name: /of 8,000 minutes/ })).toBeNull();
    expect(within(ns).queryByText(/No target/)).toBeNull();
    // The year still draws its bar, so the note names the line.
    expect(within(ns).getByText(/The line on each bar/)).toBeInTheDocument();
  });

  it('Active members view: no minutes targets', () => {
    show(data(), true, vi.fn(), 'active');
    expect(screen.queryByText('This quarter')).toBeNull();
    expect(screen.queryByText(/The line on each bar/)).toBeNull();
  });

  it('Show switches the card to Active members (owner pick B)', async () => {
    const onShow = vi.fn();
    show(data(), true, vi.fn(), 'northStar', onShow);
    await userEvent.click(screen.getByRole('combobox', { name: 'Show' }));
    await userEvent.click(screen.getByRole('option', { name: 'Active members' }));
    expect(onShow).toHaveBeenCalledWith('active');
  });

  it('Active members: weekly active as the headline, the trend, the split by role and the note', () => {
    const d = data();
    show(d, true, vi.fn(), 'active');
    const card = screen.getByRole('region', { name: 'Platform health' });
    expect(
      within(card).getByRole('heading', { level: 2, name: /Active members/ }),
    ).toBeInTheDocument();
    expect(within(card).getByText(`As of ${formatDay(d.to).date}`)).toBeInTheDocument();
    expect(within(card).getByText('weekly active members')).toBeInTheDocument();
    // 246 vs 221 at the end of the period before.
    expect(within(card).getByText('vs 221 at the end of the period before')).toBeInTheDocument();
    expect(
      within(card).getByRole('img', { name: /^Weekly active members per week, last 30 days/ }),
    ).toBeInTheDocument();
    const tile = (label: string) => within(card).getByText(label).parentElement!;
    expect(tile('Weekly active members').children[1]).toHaveTextContent('246');
    expect(
      within(tile('Weekly active members')).getByText('Mentees 204 · Mentors 42'),
    ).toBeInTheDocument();
    expect(
      within(tile('Monthly active members')).getByText('Mentees 521 · Mentors 91'),
    ).toBeInTheDocument();
    expect(tile('Stickiness (weekly of monthly)').children[1]).toHaveTextContent('40.2%');
    expect(
      within(tile('Stickiness (weekly of monthly)')).getByText('Monthly members back this week'),
    ).toBeInTheDocument();
    expect(
      within(card).getByText(/history starts on 12 Nov 2026\. Weekly = last 7 days/),
    ).toBeInTheDocument();
    // The North Star's sub-tracks are not in this view.
    expect(within(card).queryByText('Unique mentees served')).toBeNull();
  });

  it('Role filter: Mentors swaps every figure, the words and the trend, and drops the split', () => {
    const d = data();
    show(d, true, vi.fn(), 'active', vi.fn(), 'mentor');
    const card = screen.getByRole('region', { name: 'Platform health' });
    expect(within(card).getByRole('radio', { name: 'Mentors' })).toBeChecked();
    expect(within(card).getByText('weekly active mentors')).toBeInTheDocument();
    // Mentors: 42 vs 41.
    expect(within(card).getByText('vs 41 at the end of the period before')).toBeInTheDocument();
    const tile = (label: string) => within(card).getByText(label).parentElement!;
    expect(tile('Weekly active mentors').children[1]).toHaveTextContent('42');
    expect(tile('Monthly active mentors').children[1]).toHaveTextContent('91');
    expect(tile('Stickiness (weekly of monthly)').children[1]).toHaveTextContent('46.2%');
    expect(within(card).getByText('Monthly mentors back this week')).toBeInTheDocument();
    expect(within(card).queryByText(/Mentees \d+ · Mentors/)).toBeNull();
    expect(
      within(card).getByRole('img', { name: /^Weekly active mentors per week, last 30 days/ }),
    ).toBeInTheDocument();
  });

  it('the role control shows only in Active members, and picking one reports it', async () => {
    const onRole = vi.fn();
    const { unmount } = show(data(), true, vi.fn(), 'northStar', vi.fn(), 'all', onRole);
    expect(screen.queryByRole('radiogroup', { name: 'Role' })).toBeNull();
    unmount();
    show(data(), true, vi.fn(), 'active', vi.fn(), 'all', onRole);
    await userEvent.click(screen.getByRole('radio', { name: 'Mentees' }));
    expect(onRole).toHaveBeenCalledWith('mentee');
  });

  it('every point a gap in the first week: the empty pattern says when the trend starts, no chart', () => {
    const d = data();
    const gaps = d.activeMembers.series!.map((pt) => ({
      ...pt,
      value: null,
      previous: null,
      byRole: null,
    }));
    show(
      {
        ...d,
        to: '2026-11-12',
        activeMembers: { ...d.activeMembers, historyFrom: '2026-11-13', series: gaps },
      },
      true,
      vi.fn(),
      'active',
    );
    const card = screen.getByRole('region', { name: 'Platform health' });
    expect(within(card).queryByRole('img', { name: /Weekly active/ })).toBeNull();
    expect(within(card).queryByText(/from 0 to 0/)).toBeNull();
    expect(
      within(card).getByRole('heading', { level: 3, name: 'No trend yet' }),
    ).toBeInTheDocument();
    // 13 Nov plus a week: the first full 7 days end on 19 Nov.
    expect(
      within(card).getByText(
        'Weekly active members need a full week of history. The trend starts on Nov 19.',
      ),
    ).toBeInTheDocument();
  });

  it('a role with no points while the totals have some: no chart, and never "No trend yet"', () => {
    const d = data();
    const noSplit = d.activeMembers.series!.map((pt) => ({ ...pt, byRole: null }));
    show(
      { ...d, activeMembers: { ...d.activeMembers, series: noSplit } },
      true,
      vi.fn(),
      'active',
      vi.fn(),
      'mentee',
    );
    const card = screen.getByRole('region', { name: 'Platform health' });
    expect(within(card).queryByRole('img', { name: /Weekly active/ })).toBeNull();
    expect(within(card).queryByText('No trend yet')).toBeNull();
  });

  it('the first recorded day (history_from minus 1) is the first week, not before history', () => {
    const d = data();
    const gaps = d.activeMembers.series!.map((pt) => ({
      ...pt,
      value: null,
      previous: null,
      byRole: null,
    }));
    show(
      {
        ...d,
        to: '2026-11-11',
        activeMembers: { ...d.activeMembers, historyFrom: '2026-11-13', series: gaps },
      },
      true,
      vi.fn(),
      'active',
    );
    // 11 Nov is before the first recorded day (12 Nov): before history.
    expect(
      screen.getByRole('heading', { level: 3, name: 'No history for these dates' }),
    ).toBeInTheDocument();
  });

  it('a window wholly before history says from when members are recorded', () => {
    const d = data();
    const gaps = d.activeMembers.series!.map((pt) => ({
      ...pt,
      value: null,
      previous: null,
      byRole: null,
    }));
    show(
      {
        ...d,
        to: '2024-06-30',
        activeMembers: { ...d.activeMembers, historyFrom: '2026-11-13', series: gaps },
      },
      true,
      vi.fn(),
      'active',
    );
    const card = screen.getByRole('region', { name: 'Platform health' });
    expect(
      within(card).getByRole('heading', { level: 3, name: 'No history for these dates' }),
    ).toBeInTheDocument();
    expect(
      within(card).getByText('Active member history starts on 13 Nov 2026.'),
    ).toBeInTheDocument();
  });

  it('no series and no history date: no trend yet, without a date', () => {
    const d = data();
    show(
      { ...d, activeMembers: { historyFrom: null, byRole: null, series: null } },
      true,
      vi.fn(),
      'active',
    );
    expect(
      screen.getByText('Weekly active members need a full week of history.', { exact: true }),
    ).toBeInTheDocument();
  });

  it('the note takes its history date from the server; without one it says no date', () => {
    const d = data();
    const { unmount } = show(
      { ...d, activeMembers: { ...d.activeMembers, historyFrom: '2026-11-13' } },
      true,
      vi.fn(),
      'active',
    );
    expect(screen.getByText(/history starts on 13 Nov 2026\. Weekly/)).toBeInTheDocument();
    unmount();
    show(
      { ...d, activeMembers: { ...d.activeMembers, historyFrom: null } },
      true,
      vi.fn(),
      'active',
    );
    expect(screen.queryByText(/history starts on/)).toBeNull();
    expect(
      screen.getByText(/^Members who used the app while signed in\. Weekly = last 7 days/),
    ).toBeInTheDocument();
  });

  it('a role the response does not split reads No data', () => {
    const d = data();
    show(
      { ...d, activeMembers: { ...d.activeMembers, byRole: null } },
      true,
      vi.fn(),
      'active',
      vi.fn(),
      'mentee',
    );
    const card = screen.getByRole('region', { name: 'Platform health' });
    expect(
      within(card).getByText('Weekly active mentees').parentElement!.children[1],
    ).toHaveTextContent('No data');
  });

  it('Active members with no split, no trend and no figures: No data, no change, no chart', () => {
    const d = data();
    show(
      {
        ...d,
        subTracks: {
          ...d.subTracks,
          weeklyActive: null,
          monthlyActive: null,
          stickiness: { value: null, previous: 66.7 },
        },
        activeMembers: { historyFrom: null, byRole: null, series: null },
      },
      true,
      vi.fn(),
      'active',
    );
    const card = screen.getByRole('region', { name: 'Platform health' });
    expect(within(card).queryByRole('img', { name: /Weekly active/ })).toBeNull();
    expect(within(card).queryByText(/at the end of the period before/)).toBeNull();
    expect(within(card).queryByText('weekly active members')).toBeNull();
    for (const label of ['Weekly active members', 'Monthly active members']) {
      const t = within(card).getByText(label).parentElement!;
      expect(t.children[1]).toHaveTextContent('No data');
      // Label and value only: no change, no split.
      expect(t.children).toHaveLength(2);
    }
  });

  it('with Compare off hides every change line and the dashed line', () => {
    show(data(false), false);
    expect(screen.queryByText(/the period before/)).toBeNull();
    expect(screen.queryByText('Previous period')).toBeNull();
    expect(screen.queryByText(/pts$/)).toBeNull();
  });

  it('draws the eight feature cards; Explore reads "No data" with no change or sparkline', () => {
    // Explore reads PostHog: null when it isn't answering.
    const d = data();
    show({
      ...d,
      features: d.features.map((f) =>
        f.key === 'explore' ? { ...f, value: null, spark: null, contribution: null } : f,
      ),
    });
    const features = screen.getByRole('region', { name: 'Featured Metrics' });
    const cards = within(features).getAllByRole('button');
    expect(cards).toHaveLength(8);
    // Booked in first week sits right after Mentee activation.
    const names = cards.map((b) => b.getAttribute('aria-label') ?? '');
    const i = names.findIndex((n) => n.startsWith('Mentee activation'));
    expect(names[i + 1]).toMatch(/^Booked in first week: 31%/);
    const explore = within(features).getByRole('button', {
      name: 'Explore and matching: No data. Open detail',
    });
    expect(explore.querySelector('svg')).toBeNull();
    expect(within(explore).getByText('PostHog')).toBeInTheDocument();
    // A "now" number: no change line (PRD Q1).
    expect(
      within(features).getByRole('button', { name: 'Mentor supply: 58%. Open detail' }),
    ).toBeInTheDocument();
    // Messaging went down 2 points: bad, with its sign.
    expect(
      within(features).getByRole('button', { name: 'Messaging: 64%, −2 pts. Open detail' }),
    ).toHaveTextContent('Feeds sessions: 58% of confirmed sessions had a message first');
  });

  it('Explore shows its rate once PostHog answers', () => {
    show(data());
    const features = screen.getByRole('region', { name: 'Featured Metrics' });
    expect(
      within(features).getByRole('button', { name: /^Explore and matching: 34%/ }),
    ).toBeInTheDocument();
  });

  it('a feature card opens its tab', async () => {
    const onOpen = vi.fn();
    show(data(), true, onOpen);
    await userEvent.click(screen.getByRole('button', { name: /^Booking:/ }));
    expect(onOpen).toHaveBeenCalledWith('sessions');
  });

  it('is empty only when nothing was completed and no feature has a number', () => {
    const d = data();
    expect(isOverviewEmpty(d)).toBe(false);
    const quiet = {
      ...d,
      northStar: {
        ...d.northStar,
        completed: { value: 0, previous: 3 },
        series: d.northStar.series.map((p) => ({ ...p, value: 0 })),
      },
      subTracks: {
        ...d.subTracks,
        uniqueMentees: { value: 0, previous: 1 },
        mentorsDelivered: { value: 0, previous: 1 },
        weeklyActive: { value: 0, previous: 1 },
        monthlyActive: null,
      },
      minutes: { ...d.minutes!, delivered: { value: 0, previous: 120 } },
    };
    // Minutes delivered with nothing else: still a number to show.
    const featureless = quiet.features.map((f) => ({ ...f, value: null }));
    expect(
      isOverviewEmpty({
        ...quiet,
        features: featureless,
        minutes: { ...quiet.minutes!, delivered: { value: 90, previous: null } },
      }),
    ).toBe(false);
    // A quiet week still has Mentor supply and the other feature numbers.
    expect(isOverviewEmpty(quiet)).toBe(false);
    expect(
      isOverviewEmpty({ ...quiet, features: quiet.features.map((f) => ({ ...f, value: null })) }),
    ).toBe(true);
    // Members active with nothing else to read (review on PR 575): still a number to show.
    const noFeatures = quiet.features.map((f) => ({ ...f, value: null }));
    expect(
      isOverviewEmpty({
        ...quiet,
        features: noFeatures,
        subTracks: { ...quiet.subTracks, monthlyActive: { value: 12, previous: null } },
      }),
    ).toBe(false);
    // A real 0% (no listed mentor free) is a number, not an absence.
    expect(
      isOverviewEmpty({
        ...quiet,
        features: quiet.features.map((f) => ({
          ...f,
          value: f.key === 'mentor_supply' ? { value: 0, previous: null } : null,
        })),
      }),
    ).toBe(false);
  });

  it('leaves out a feature card the backend added before its words exist', () => {
    const d = data();
    const unknown = {
      ...d.features[0]!,
      key: 'not_yet_named',
    } as unknown as (typeof d.features)[number];
    show({ ...d, features: [...d.features, unknown] });
    const features = screen.getByRole('region', { name: 'Featured Metrics' });
    expect(within(features).getAllByRole('button')).toHaveLength(d.features.length);
  });
});
