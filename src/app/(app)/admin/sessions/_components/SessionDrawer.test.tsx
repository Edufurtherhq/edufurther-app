import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SessionDrawer } from './SessionDrawer';
import { ZONE, awaitingDetail, completedDetail, noShowDetail } from './sessionTestFixtures';

type P = Parameters<typeof SessionDrawer>[0];
const renderDrawer = (p: Partial<P> & Pick<P, 'row'>) =>
  render(
    <SessionDrawer
      detail={undefined}
      detailStatus="ready"
      onRetry={() => {}}
      zone={ZONE}
      onClose={() => {}}
      {...p}
    />,
  );

describe('SessionDrawer', () => {
  it('header: type, status, full id with copy, when in WAT, topic, and the mentor’s own time', () => {
    const d = noShowDetail();
    renderDrawer({ row: d, detail: d });
    const dialog = screen.getByRole('dialog', { name: 'School shortlist review' });
    expect(within(dialog).getByRole('heading', { level: 2 })).toHaveTextContent(
      'School shortlist review',
    );
    expect(within(dialog).getByText('No-show')).toBeInTheDocument();
    expect(within(dialog).getByText(d.id)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Copy session ID' })).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Tue, Dec 15, 4:00 to 4:45 pm WAT · Choosing between three UK schools',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Mentor’s time 3:00 pm GMT')).toBeInTheDocument();
  });

  it('copies the id and says so', async () => {
    const user = userEvent.setup();
    const write = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: write },
      configurable: true,
    });
    const d = noShowDetail();
    renderDrawer({ row: d, detail: d });
    await user.click(screen.getByRole('button', { name: 'Copy session ID' }));
    expect(write).toHaveBeenCalledWith(d.id);
    expect(await screen.findByText('Session ID copied')).toBeInTheDocument();
  });

  it('people: links to each person’s admin page, with their attendance', () => {
    const d = noShowDetail();
    renderDrawer({ row: d, detail: d });
    const people = screen.getByRole('region', { name: 'People' });
    expect(within(people).getByRole('link', { name: 'Amara Okafor' })).toHaveAttribute(
      'href',
      '/admin/credits',
    );
    expect(within(people).getByRole('link', { name: 'Tunde Bakare' })).toHaveAttribute(
      'href',
      '/admin/mentors?mentor=user-tunde',
    );
    expect(within(people).getByText('Mentee · Attended')).toHaveClass('success');
    expect(within(people).getByText('Mentor · No-show')).toHaveClass('danger');
  });

  it('the timeline is an ordered list, one line per item naming who and when', () => {
    const d = noShowDetail();
    renderDrawer({ row: d, detail: d });
    const list = screen.getByRole('list', { name: 'What happened' });
    expect(list.tagName).toBe('OL');
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(6);
    expect(
      within(items[1]!).getByText(
        'Mentor, Accepted, Thu, Dec 10, 2:40 pm, 5 h 28 min after the request',
      ),
    ).toHaveClass('sr-only');
    expect(within(items[3]!).getByText(/Mentor, Didn’t press Join$/)).toBeInTheDocument();
  });

  it('a completed session shows how long they were together, and no placeholder', () => {
    const d = completedDetail();
    renderDrawer({ row: d, detail: d });
    expect(screen.getByText(/· Together 41 min$/)).toBeInTheDocument();
    expect(screen.queryByText(/Didn’t press Join/)).not.toBeInTheDocument();
  });

  it('awaiting approval: the request alone', () => {
    const d = awaitingDetail();
    renderDrawer({ row: d, detail: d });
    expect(screen.getByText('Awaiting approval')).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: 'What happened' })).getAllByRole('listitem'),
    ).toHaveLength(1);
  });

  it('a removed session type titles the drawer so', () => {
    const d = { ...completedDetail(), typeName: null };
    renderDrawer({ row: d, detail: d });
    expect(screen.getByRole('dialog', { name: 'Session type removed' })).toBeInTheDocument();
  });

  it('loading: the header from the row, skeletons below', () => {
    const d = noShowDetail();
    renderDrawer({ row: d, detailStatus: 'loading' });
    expect(screen.getByText('Loading the session')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tunde Bakare' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'What happened' })).not.toBeInTheDocument();
  });

  it('error: what happened, and Try again', async () => {
    const onRetry = vi.fn();
    renderDrawer({ row: noShowDetail(), detailStatus: 'error', onRetry });
    expect(screen.getByRole('alert')).toHaveTextContent('We couldn’t load this session');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
