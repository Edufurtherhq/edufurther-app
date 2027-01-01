import { render, screen, within } from '@testing-library/react';
import { toSessions, type Delivery, type Sessions } from '@/lib/api/data/adminAnalytics';
import { mockSection, mockWindow } from '@/lib/api/mock/adminAnalytics';
import { isSessionsEmpty, SessionsTab } from './SessionsTab';

const sessions = (compare = true, now = new Date()): Sessions =>
  toSessions(mockSection('sessions', mockWindow({ compare: String(compare) }, now)!, false));
/** Before the backend sends delivery: the eight KPIs and guardrails. */
const data = (compare = true): Sessions => ({ ...sessions(compare), delivery: null });

describe('SessionsTab without delivery', () => {
  it('shows the eight KPIs with their signed changes', () => {
    render(<SessionsTab data={data()} compare />);
    const section = screen.getByRole('region', { name: 'Sessions' });
    expect(within(section).getByText('Database')).toBeInTheDocument();
    const card = (label: string) => within(section).getByText(label).parentElement!;
    expect(card('Acceptance rate')).toHaveTextContent('84%+2 pts');
    // Median time to reply fell from 7.1 to 6.2 hours: good.
    expect(card('Median time to reply')).toHaveTextContent('6.2 h−12.7%');
    // Reports went 1 → 2: shown as a difference.
    expect(card('Reports')).toHaveTextContent('2+1');
    expect(card('Average rating')).toHaveTextContent('4.8No change');
  });

  it('shows how requests end, with the top no-show reason in our words', () => {
    render(<SessionsTab data={data()} compare />);
    expect(screen.getByText('Completed').nextSibling!.firstChild).toHaveAttribute(
      'title',
      expect.stringMatching(/^Completed: 71% of requests \(\d+\)$/),
    );
    expect(
      screen.getByText(
        /Share of requests made in this period\. Top no-show reason: “Forgot the time” \(41%\)\./,
      ),
    ).toBeInTheDocument();
  });

  it('marks each guardrail Worse or Better, lower being better', () => {
    render(<SessionsTab data={data()} compare />);
    const g = screen.getByRole('region', { name: 'Guardrails' });
    expect(within(g).getByText('+0.9 pts · Worse')).toBeInTheDocument();
    expect(within(g).getByText('−0.4 pts · Better')).toBeInTheDocument();
    expect(within(g).getByText('6.8%')).toBeInTheDocument();
  });

  it('with Compare off shows no change lines', () => {
    render(<SessionsTab data={data(false)} compare={false} />);
    expect(screen.queryByText(/pts/)).toBeNull();
    expect(screen.queryByText('No change')).toBeNull();
  });

  it('is empty only when every KPI and guardrail is empty', () => {
    const d = data();
    const zero = { value: 0, previous: 2 };
    const noRequests = {
      ...d,
      kpis: { ...d.kpis, requests: zero, reports: zero },
      outcomes: { ...d.outcomes, requests: 0 },
    };
    // No new request, but sessions booked earlier were completed and reviewed.
    expect(isSessionsEmpty(noRequests)).toBe(false);
    const kpis = Object.fromEntries(Object.keys(d.kpis).map((k) => [k, zero])) as typeof d.kpis;
    const guardrails = Object.fromEntries(
      Object.keys(d.guardrails).map((k) => [k, { value: null, previous: null }]),
    ) as typeof d.guardrails;
    expect(isSessionsEmpty({ ...noRequests, kpis, guardrails })).toBe(true);
    // Sessions due in the window are something to read.
    const due = sessions().delivery!;
    expect(isSessionsEmpty({ ...noRequests, kpis, guardrails, delivery: due })).toBe(false);
  });

  it('a flat guardrail reads "No change" once, with no verdict', () => {
    const d = data();
    render(
      <SessionsTab
        data={{ ...d, guardrails: { ...d.guardrails, noShowRate: { value: 6.8, previous: 6.8 } } }}
        compare
      />,
    );
    const g = screen.getByRole('region', { name: 'Guardrails' });
    expect(within(g).getByText('No change')).toBeInTheDocument();
    expect(within(g).queryByText(/No change · No change/)).toBeNull();
  });
});

describe('SessionsTab by question', () => {
  const withDelivery = (patch: Partial<Delivery>, to = '2027-02-10'): Sessions => {
    const d = sessions();
    return { ...d, to, delivery: { ...d.delivery!, ...patch } };
  };
  const card = (region: HTMLElement, label: string) =>
    within(region).getByText(label).parentElement!;

  it('asks three questions, with Guardrails and How requests end hidden', () => {
    render(<SessionsTab data={sessions()} compare />);
    for (const q of [
      'Did booked sessions happen?',
      'Do requests get answered?',
      'Were sessions good?',
    ])
      expect(screen.getByRole('region', { name: q })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Guardrails' })).toBeNull();
    expect(screen.queryByText('How requests end')).toBeNull();
    expect(screen.queryByText('Show-up rate')).toBeNull();
  });

  it('shows delivery with its changes and the missed reasons, most first', () => {
    render(<SessionsTab data={sessions(true, new Date('2026-12-15T12:00:00Z'))} compare />);
    const q = screen.getByRole('region', { name: 'Did booked sessions happen?' });
    expect(card(q, 'Delivery rate')).toHaveTextContent('86.3%+2.2 pts');
    expect(card(q, 'Sessions due')).toHaveTextContent('248+7.4%');
    expect(card(q, 'Went ahead')).toHaveTextContent('214+10.3%');
    // The window ends in 2026: no target yet.
    expect(card(q, 'Delivery rate')).toHaveTextContent(
      'No target for 2026: targets start in 2027.',
    );
    const labels = within(q)
      .getAllByText(/didn’t join|cancelled late|Expired|Not recorded|Neither/)
      .map((e) => e.textContent);
    expect(labels[0]).toBe('Mentee didn’t join');
    expect(labels).toHaveLength(7);
    // 11 missed against 8: more is worse.
    expect(within(q).getByText('Mentee didn’t join').parentElement).toHaveTextContent(
      'Mentee didn’t join11+3',
    );
    expect(within(q).getByText('+3')).toHaveClass(/bad/);
    expect(
      within(q).getByText('Missed sessions due in this period, by reason. 34 in all.'),
    ).toBeInTheDocument();
  });

  it('says on target, off target, or a target with nothing due, naming the quarter', () => {
    const { rerender } = render(
      <SessionsTab data={withDelivery({ missedTarget: 35, offTarget: false })} compare={false} />,
    );
    expect(screen.getByText('On target: 35% or less missed (Q1 2027)')).toBeInTheDocument();
    rerender(
      <SessionsTab
        data={withDelivery({ missedTarget: 30, offTarget: true }, '2027-05-31')}
        compare={false}
      />,
    );
    expect(screen.getByText('Off target: more than 30% missed (Q2 2027)')).toBeInTheDocument();
    rerender(
      <SessionsTab data={withDelivery({ missedTarget: 35, offTarget: null })} compare={false} />,
    );
    expect(screen.getByText('Target: 35% or less missed (Q1 2027)')).toBeInTheDocument();
    rerender(
      <SessionsTab
        data={withDelivery({ missedTarget: null, offTarget: null }, '2028-01-31')}
        compare={false}
      />,
    );
    expect(screen.getByText('No target for 2028.')).toBeInTheDocument();
  });

  it('reads request expiry and booked-again on their own questions', () => {
    render(<SessionsTab data={sessions()} compare />);
    const answered = screen.getByRole('region', { name: 'Do requests get answered?' });
    // Expiry fell 9.6 → 9.2: lower is better.
    expect(card(answered, 'Request expiry rate')).toHaveTextContent('9.2%−0.4 pts');
    const good = screen.getByRole('region', { name: 'Were sessions good?' });
    expect(card(good, 'Booked again within 60 days')).toHaveTextContent('34%+3 pts');
    expect(card(good, 'Reports')).toHaveTextContent('2+1');
  });

  it('a missed count not sent reads "No data", not 0', () => {
    const d = sessions().delivery!;
    render(
      <SessionsTab
        data={withDelivery({
          missed: { ...d.missed, unrecorded: { value: null, previous: null } },
        })}
        compare={false}
      />,
    );
    expect(screen.getByText('Not recorded who missed').parentElement).toHaveTextContent(
      'Not recorded who missedNo data',
    );
    expect(
      screen.getByText('Missed sessions due in this period, by reason. 32 in all.'),
    ).toBeInTheDocument();
  });

  it('with nothing missed draws empty bars and says 0 in all', () => {
    const d = sessions().delivery!;
    const none = Object.fromEntries(
      Object.keys(d.missed).map((k) => [k, { value: 0, previous: null }]),
    ) as Delivery['missed'];
    render(<SessionsTab data={withDelivery({ missed: none })} compare={false} />);
    expect(
      screen.getByText('Missed sessions due in this period, by reason. 0 in all.'),
    ).toBeInTheDocument();
  });
});

describe('SessionsTab least reliable mentors', () => {
  const panel = () => screen.getByRole('table', { name: 'Least reliable mentors' });

  it('lowest first; each name opens that mentor on the Mentors page', () => {
    render(<SessionsTab data={sessions()} compare />);
    const rows = within(panel()).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(5);
    expect(within(rows[0]!).getByRole('link', { name: 'Joshua Lorell' })).toHaveAttribute(
      'href',
      '/admin/mentors?mentor=m-jl',
    );
    expect(rows[0]).toHaveTextContent('58.3%');
    expect(rows[0]).toHaveTextContent('7 kept · 5 missed');
  });

  it('none with 5 or more sessions yet: says so', () => {
    render(<SessionsTab data={{ ...sessions(), leastReliable: [] }} compare />);
    expect(
      screen.getByText('No mentor has 5 or more sessions counted in this period yet.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: 'Least reliable mentors' })).not.toBeInTheDocument();
  });

  it('shows in the older layout too, when delivery isn’t sent', () => {
    render(<SessionsTab data={data()} compare />);
    expect(panel()).toBeInTheDocument();
  });

  it('not sent: no panel', () => {
    render(<SessionsTab data={{ ...sessions(), leastReliable: null }} compare />);
    expect(screen.queryByText('Least reliable mentors')).not.toBeInTheDocument();
  });

  it('no name on file reads "Unnamed mentor", never "Deleted user"', () => {
    const s = toSessions({
      ...(mockSection('sessions', mockWindow({ compare: 'true' })!, false) as object),
      least_reliable: [
        { mentor_id: 'x', first_name: null, last_name: ' ', score: 50, kept: 3, missed: 3 },
      ],
    } as never);
    expect(s.leastReliable?.[0]?.name).toBe('Unnamed mentor');
  });
});
