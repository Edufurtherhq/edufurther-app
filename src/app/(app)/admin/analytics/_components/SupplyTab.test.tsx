import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toSupply } from '@/lib/api/data/adminAnalytics';
import { mockSection, mockWindow } from '@/lib/api/mock/adminAnalytics';
import { isSupplyEmpty, SupplyTab } from './SupplyTab';

const supply = (over: Partial<ReturnType<typeof toSupply>> = {}) => ({
  ...toSupply(mockSection('supply', mockWindow({})!, false)),
  ...over,
});

const firstCells = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell'));

describe('Supply tab', () => {
  it('shows the cohort with each step converted from the one before', () => {
    render(<SupplyTab compare={false} data={supply()} />);
    const section = screen.getByRole('region', { name: 'Mentor supply' });
    expect(within(section).getByText('Database')).toBeInTheDocument();
    // Mock, 30 days: applied 38, approved 21 (55%), listed 19 (90%), bookable 11 (58%).
    expect(within(section).getByText('Applied').parentElement).toHaveTextContent(/^Applied38$/);
    expect(within(section).getByText('Approved').parentElement).toHaveTextContent('21 55%');
    expect(within(section).getByText('Bookable (now)').parentElement).toHaveTextContent('11 58%');
    expect(
      within(section).getByText(
        'Median time in review: 3.4 days. Unlisted this period: 2. Bookable = listed with a free slot in 14 days.',
      ),
    ).toBeInTheDocument();
  });

  it('drops the review sentence when there is no median', () => {
    render(<SupplyTab compare={false} data={supply({ medianReviewDays: null })} />);
    expect(screen.getByText(/^Unlisted this period: 2\./)).toBeInTheDocument();
  });

  it('sorts places by mentees per mentor, with no flag or warning', () => {
    render(<SupplyTab compare={false} data={supply()} />);
    const table = screen.getByRole('table', { name: 'Demand and supply by destination' });
    expect(firstCells(table).map((c) => [c[0]!.textContent, c[3]!.textContent])).toEqual([
      ['United Kingdom', '16.0'],
      ['Canada', '14.2'],
      ['United States', '7.1'],
      ['Germany', '5.5'],
      ['Ireland', '4.7'],
    ]);
    expect(screen.queryByText(/flagged/)).toBeNull();
    expect(screen.getByText('Sorted by mentees per mentor.')).toBeInTheDocument();
  });

  it('School lists schools, a school with no bookable mentor first', async () => {
    render(<SupplyTab compare={false} data={supply()} />);
    await userEvent.click(screen.getByRole('radio', { name: 'School' }));
    const table = screen.getByRole('table', { name: 'Demand and supply by destination' });
    expect(within(table).getByRole('columnheader', { name: 'School' })).toBeInTheDocument();
    const first = firstCells(table)[0]!;
    expect(first[0]).toHaveTextContent('University College Dublin');
    expect(first[3]).toHaveTextContent('No mentors');
  });

  it('is empty only when nothing happened', () => {
    expect(isSupplyEmpty(supply())).toBe(false);
    expect(
      isSupplyEmpty(
        supply({
          cohort: { applied: 0, approved: 0, listed: 0, bookable: 0 },
          unlisted: 0,
          byCountry: [],
          bySchool: [],
          byHelpArea: [],
          mentors: { ...supply().mentors!, active: { value: 0, previous: null }, bookable: 0 },
        }),
      ),
    ).toBe(true);
  });

  it('mentors bookable now, or help areas with mentees, are not empty', () => {
    const none = { applied: 0, approved: 0, listed: 0, bookable: 0 };
    const quiet = supply({ cohort: none, unlisted: 0, byCountry: [], bySchool: [] });
    const idle = { ...quiet.mentors!, active: { value: 0, previous: null } };
    expect(isSupplyEmpty({ ...quiet, byHelpArea: [], mentors: idle })).toBe(false);
    expect(isSupplyEmpty({ ...quiet, mentors: { ...idle, bookable: 0 } })).toBe(false);
  });

  it('a mentor who delivered in the window is not empty', () => {
    const none = { applied: 0, approved: 0, listed: 0, bookable: 0 };
    const d = supply({ cohort: none, unlisted: 0, byCountry: [], bySchool: [] });
    expect(isSupplyEmpty(d)).toBe(false);
  });
});

describe('Supply tab: mentors (decision 386)', () => {
  const mentors = supply().mentors!;
  // The tile's label comes before the table's column of the same name.
  const tile = (label: string) => screen.getAllByText(label)[0]!.parentElement!;
  const withQuarter = (q: Partial<typeof mentors.quarter>) =>
    supply({ to: '2027-02-10', mentors: { ...mentors, quarter: { ...mentors.quarter, ...q } } });

  it('bookable now, active in the period, and the top 10’s share, each saying what it counts', () => {
    render(<SupplyTab compare={false} data={supply({ to: '2026-12-17' })} />);
    expect(tile('Bookable mentors')).toHaveTextContent(
      /^Bookable mentors64Right now\. Listed with a free slot in the next 14 days\.$/,
    );
    expect(tile('Active mentors')).toHaveTextContent('41');
    expect(tile('Active mentors')).toHaveTextContent('Held at least one session in this period.');
    expect(tile('Top 10 mentors’ share')).toHaveTextContent(
      '46%Of minutes delivered, from 41 mentors who delivered.',
    );
  });

  it('no target in 2026: says targets start in 2027', () => {
    render(
      <SupplyTab
        compare={false}
        data={supply({
          to: '2026-12-17',
          mentors: {
            ...mentors,
            quarter: { label: '2026-Q4', active: 30, target: null, reached: null },
          },
        })}
      />,
    );
    expect(screen.getByText('No target for 2026: targets start in 2027.')).toHaveClass('status');
  });

  it('target reached, or how far along, for the quarter', () => {
    const { unmount } = render(
      <SupplyTab
        compare={false}
        data={withQuarter({ label: '2027-Q1', active: 27, target: 25, reached: true })}
      />,
    );
    expect(screen.getByText('Target reached: 27 of 25 for Q1 2027')).toHaveClass('positive');
    unmount();
    render(
      <SupplyTab
        compare={false}
        data={withQuarter({ label: '2027-Q1', active: 18, target: 25, reached: false })}
      />,
    );
    expect(screen.getByText('18 of 25 for Q1 2027')).toHaveClass('neutral');
  });

  it('no minutes in the period: the share reads "No data"', () => {
    render(
      <SupplyTab
        compare={false}
        data={supply({ mentors: { ...mentors, topShare: { value: null, previous: null } } })}
      />,
    );
    expect(tile('Top 10 mentors’ share')).toHaveTextContent(/^Top 10 mentors’ shareNo data/);
  });

  it('comparing: active up is good, the top 10’s share down is good', () => {
    const m = {
      ...mentors,
      active: { value: 41, previous: 38 },
      topShare: { value: 46, previous: 49 },
    };
    render(<SupplyTab compare data={supply({ mentors: m })} />);
    const active = within(tile('Active mentors')).getByText(/^\+7\.9%/);
    expect(active).toHaveClass('positive');
    const share = within(tile('Top 10 mentors’ share')).getByText(/pts/);
    expect(share).toHaveTextContent('3 pts');
    expect(share).toHaveClass('positive');
  });

  it('not comparing, or no previous: no change line', () => {
    render(<SupplyTab compare={false} data={supply()} />);
    expect(within(tile('Active mentors')).queryByText(/%$/)).not.toBeInTheDocument();
  });

  it('not sent: no tiles', () => {
    render(<SupplyTab compare={false} data={supply({ mentors: null })} />);
    expect(screen.queryByText('Active mentors')).not.toBeInTheDocument();
  });

  it('Help area groups demand by help area', async () => {
    render(<SupplyTab compare={false} data={supply()} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Help area' }));
    const table = screen.getByRole('table', { name: 'Demand and supply by help area' });
    expect(within(table).getByRole('columnheader', { name: 'Help area' })).toBeInTheDocument();
    // 64 mentees over 4 bookable mentors: the highest ratio, first.
    expect(firstCells(table)[0]![0]).toHaveTextContent('Scholarships & funding');
  });

  it('no help areas sent: no Help area choice', () => {
    render(<SupplyTab compare={false} data={supply({ byHelpArea: null })} />);
    expect(screen.queryByRole('radio', { name: 'Help area' })).not.toBeInTheDocument();
  });
});
