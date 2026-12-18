import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SessionTable } from './SessionTable';
import { NOW, ZONE, rowsByStatus } from './sessionTestFixtures';

const renderTable = (p: Partial<Parameters<typeof SessionTable>[0]> = {}) =>
  render(
    <SessionTable
      rows={rowsByStatus()}
      statusFilter={null}
      zone={ZONE}
      now={NOW}
      openId={null}
      onOpen={() => {}}
      rowRef={() => () => {}}
      {...p}
    />,
  );

const cells = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((c) => c.textContent);

describe('SessionTable', () => {
  it('All: a Details column, each row in its own status’s words', () => {
    renderTable();
    const table = screen.getByRole('table', { name: 'Sessions' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Session', 'Mentee', 'Mentor', 'When', 'Status', 'Details']);
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((r) => cells(r).at(-1))).toEqual([
      '10.7 h',
      'In 2 days',
      'Mentee left early',
      'Mentor missed',
      'Never booked',
      'Canceled by mentor',
      'Never booked',
      'Never booked',
    ]);
    expect(rows.map((r) => cells(r)[4])).toEqual([
      'Awaiting approval',
      'Upcoming',
      'Completed',
      'No-show',
      'Expired',
      'Canceled',
      'Declined',
      'Withdrawn',
    ]);
  });

  it('a row: type name and short id, both people, when in the admin’s zone', () => {
    renderTable({ rows: rowsByStatus().slice(1, 2) });
    const [, row] = screen.getAllByRole('row');
    const c = cells(row!);
    expect(c[0]).toContain('School shortlist review');
    expect(c[0]).toContain('20000000');
    expect(c[1]).toContain('Amara Okafor');
    expect(c[2]).toContain('Tunde Bakare');
    expect(c[3]).toBe('Thu, Dec 17, 4:00 pm');
  });

  it('a phone card shows the status under All, and the status’s detail under one tile', () => {
    const pending = rowsByStatus().slice(0, 1);
    const line1 = () => screen.getAllByRole('button', { expanded: false })[0]!.parentElement!;
    const { unmount } = renderTable({ rows: pending });
    expect(within(line1()).getByText('Awaiting approval')).toBeInTheDocument();
    unmount();
    renderTable({ rows: pending, statusFilter: 'pending' });
    expect(within(line1()).queryByText('Awaiting approval')).not.toBeInTheDocument();
  });

  it('the last column’s header follows the status filter', () => {
    const { rerender } = renderTable({ statusFilter: 'pending', rows: rowsByStatus().slice(0, 1) });
    expect(screen.getByRole('columnheader', { name: 'Waiting' })).toBeInTheDocument();
    for (const [f, head] of [
      ['confirmed', 'Starts'],
      ['completed', 'Who came'],
      ['noShow', 'Who came'],
    ] as const) {
      rerender(
        <SessionTable
          rows={[]}
          statusFilter={f}
          zone={ZONE}
          now={NOW}
          openId={null}
          onOpen={() => {}}
          rowRef={() => () => {}}
        />,
      );
      expect(screen.getByRole('columnheader', { name: head })).toBeInTheDocument();
    }
  });

  it('a removed session type reads so, muted', () => {
    renderTable({ rows: rowsByStatus().filter((r) => r.typeName === null) });
    const open = screen.getByRole('button', { name: /^Open Session type removed/ });
    expect(open).toHaveTextContent('Session type removed');
    expect(open).toHaveClass('removed');
  });

  it('the row’s one button opens it, and the open row shows it', async () => {
    const onOpen = vi.fn();
    const rows = rowsByStatus();
    renderTable({ onOpen, openId: rows[1]!.id });
    const open = screen.getByRole('button', {
      name: 'Open School shortlist review, Amara Okafor with Tunde Bakare',
      expanded: true,
    });
    expect(open.closest('[role="row"]')).toHaveClass('open');
    await userEvent.click(open);
    expect(onOpen).toHaveBeenCalledWith(rows[1]!.id);
  });

  it('the wait reads amber within 2 h of respond-by', () => {
    renderTable({ rows: rowsByStatus().slice(0, 1) });
    const [, row] = screen.getAllByRole('row');
    const last = within(row!).getAllByRole('cell').at(-1)!;
    expect(within(last).getByText('10.7 h')).toHaveClass('warning');
  });
});
