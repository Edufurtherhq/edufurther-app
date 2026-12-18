import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SessionDrawer } from './SessionDrawer';
import { NOW, ZONE, awaitingDetail, completedDetail, noShowDetail } from './sessionTestFixtures';

type P = Parameters<typeof SessionDrawer>[0];
const renderDrawer = (p: Partial<P> & Pick<P, 'row'>) =>
  render(
    <SessionDrawer
      detail={undefined}
      detailStatus="ready"
      onRetry={() => {}}
      zone={ZONE}
      now={NOW}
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

  it('a stale row from the list gives way to the detail once it loads', () => {
    const d = noShowDetail();
    // The list still had it as upcoming, before it was settled.
    const stale = { ...d, status: 'confirmed' as const };
    const { rerender } = renderDrawer({ row: stale, detail: undefined, detailStatus: 'loading' });
    expect(screen.getByText('Upcoming')).toBeInTheDocument();
    rerender(
      <SessionDrawer
        row={stale}
        detail={d}
        detailStatus="ready"
        onRetry={() => {}}
        zone={ZONE}
        now={NOW}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText('No-show')).toBeInTheDocument();
    expect(screen.queryByText('Upcoming')).not.toBeInTheDocument();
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
    // Mentees have no admin page to land on: plain text, not a link.
    expect(within(people).queryByRole('link', { name: 'Amara Okafor' })).not.toBeInTheDocument();
    expect(within(people).getByText('Amara Okafor')).toBeInTheDocument();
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
        'Mentor, Accepted, Thu, Dec 10, 2:40 pm, 5.5 h after the request',
      ),
    ).toHaveClass('sr-only');
    expect(within(items[3]!).getByText(/Mentor, Didn’t press Join$/)).toBeInTheDocument();
  });

  it('booking answers: a closed section of the members’ answers; none, no section', async () => {
    const user = userEvent.setup();
    const d = awaitingDetail();
    d.answers = [
      {
        questionId: 'q1',
        question: 'What would you like to talk about?',
        kind: 'free_text',
        retired: false,
        answered: true,
        required: true,
        text: 'Two offers.',
        file: null,
      },
    ];
    const { unmount } = renderDrawer({ row: d, detail: d });
    const toggle = screen.getByRole('button', { name: 'Booking answers' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(screen.getByText('What would you like to talk about?')).toBeVisible();
    expect(screen.getByText('Two offers.')).toBeVisible();
    unmount();
    renderDrawer({ row: noShowDetail(), detail: noShowDetail() });
    expect(screen.queryByRole('button', { name: 'Booking answers' })).not.toBeInTheDocument();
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

  it('a removed session type titles the drawer so, muted, and the timeline still draws', () => {
    const d = { ...completedDetail(), typeName: null };
    renderDrawer({ row: d, detail: d });
    const dialog = screen.getByRole('dialog', { name: 'Session type removed' });
    expect(within(dialog).getByText('Session type removed', { selector: 'h2 span' })).toHaveClass(
      'removed',
    );
    expect(
      within(screen.getByRole('list', { name: 'What happened' })).getAllByRole('listitem'),
    ).toHaveLength(4);
  });

  it('the mentor’s time names their day when it isn’t the admin’s', () => {
    const d = {
      ...noShowDetail(),
      startsAt: '2026-12-15T23:30:00Z',
      endsAt: '2026-12-16T00:15:00Z',
      mentor: { ...noShowDetail().mentor, timeZone: 'America/New_York' },
    };
    renderDrawer({ row: d, detail: d });
    // 12:30 am Wed in Lagos; 6:30 pm Tue in New York.
    expect(screen.getByText('Mentor’s time Tue, Dec 15, 6:30 pm EST')).toBeInTheDocument();
  });

  it('the timeline list is named by its heading', () => {
    const d = noShowDetail();
    renderDrawer({ row: d, detail: d });
    const heading = screen.getByRole('heading', { level: 3, name: 'What happened' });
    expect(screen.getByRole('list', { name: 'What happened' })).toHaveAttribute(
      'aria-labelledby',
      heading.id,
    );
  });

  it('a request past its respond-by reads Expired in the header', () => {
    const d = { ...awaitingDetail(), respondBy: '2026-12-15T11:00:00Z' };
    renderDrawer({ row: d, detail: d });
    expect(screen.getByText('Expired')).toBeInTheDocument();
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
