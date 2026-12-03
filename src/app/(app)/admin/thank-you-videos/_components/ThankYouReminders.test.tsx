import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { admin, renderScreen, res } from '../../_test/adminHarness';
import { V, waiting, wire } from './thankYouFixtures';

const h = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  previewing: false,
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/admin/thank-you-videos' }));
vi.mock('@/lib/utils/replaceQuery', () => ({ pushQuery: vi.fn(), replaceQuery: vi.fn() }));
vi.mock('@/lib/api/data/http', () => ({ api: { GET: h.GET, POST: h.POST } }));
vi.mock('@/lib/api/data/viewer', () => ({ useViewer: () => admin() }));
vi.mock('@/lib/api/data/previewStore', async (orig) => ({
  ...(await orig<object>()),
  isPreviewing: () => h.previewing,
}));

const { ThankYouScreen } = await import('./ThankYouScreen');

const HOUR = 60 * 60_000;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const ZAINAB = waiting(4, 'Zainab', 'Musa', 'Yusuf');
const KEMI = waiting(6, 'Kemi', 'Ojo', 'Ada', { last_reminded_at: ago(HOUR) });
const AMA = waiting(7, 'Ama', 'Kufuor', 'Tunde', { last_reminded_at: '2026-11-28T09:00:00Z' });

function serve(rows = [ZAINAB, KEMI, AMA]) {
  h.GET.mockImplementation(async (_p: string, init: { params: { query?: { status?: string } } }) =>
    res({
      data: init.params.query?.status === 'invited' ? rows : [wire({}), ...rows],
      next_cursor: null,
    }),
  );
}
const sent = (ids: string[], skipped: { invite_id: string; reason: string }[] = []) =>
  res({ sent: ids, skipped });
const posts = () =>
  h.POST.mock.calls.filter(([p]) => p === '/api/v1/admin/thank-you-videos/remind');
const listCalls = () => h.GET.mock.calls.length;

const user = () => userEvent.setup();
const rowOf = (name: string) => screen.getByText(name).closest('[role="row"]') as HTMLElement;
async function waitingTab() {
  renderScreen(<ThankYouScreen />);
  await screen.findByRole('table');
  await user().click(screen.getByRole('tab', { name: 'Waiting for video' }));
  await screen.findByText('Zainab M.');
}
async function remindOne(name: string) {
  await user().click(within(rowOf(name)).getByRole('button', { name: /Send a reminder to/ }));
  return screen.getByRole('alertdialog');
}

beforeEach(() => {
  h.GET.mockReset();
  h.POST.mockReset();
  h.previewing = false;
});

describe('Thank-you videos: the Waiting tab', () => {
  it('a Last reminder column, a box per row, select all, and each row’s last reminder', async () => {
    serve();
    await waitingTab();
    expect(screen.getByRole('columnheader', { name: 'Last reminder' })).toBeInTheDocument();
    expect(within(rowOf('Zainab M.')).getAllByText('No reminder sent').length).toBeGreaterThan(0);
    expect(within(rowOf('Ama K.')).getAllByText('Reminded Nov 28').length).toBeGreaterThan(0);
    expect(screen.getByRole('checkbox', { name: 'Select Zainab M.' })).not.toBeChecked();
    const all = screen.getByRole('checkbox', { name: 'Select all mentees waiting' });
    await user().click(screen.getByRole('checkbox', { name: 'Select Kemi O.' }));
    expect((all as HTMLInputElement).indeterminate).toBe(true);
    await user().click(all);
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(4);
    expect(screen.getByRole('region', { name: 'Bulk actions' })).toHaveTextContent('3 selected');
    await user().click(all);
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).toBeNull();
  });

  it('All shows Send reminder on waiting rows, with no boxes', async () => {
    serve();
    renderScreen(<ThankYouScreen />);
    await screen.findByRole('table');
    await user().click(screen.getByRole('tab', { name: 'All' }));
    await screen.findByText('Zainab M.');
    expect(
      within(rowOf('Zainab M.')).getByRole('button', { name: 'Send a reminder to Zainab M.' }),
    );
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});

describe('Thank-you videos: sending reminders', () => {
  it('one row: the confirm names them and shows the email; Send sends it, toasts, refetches', async () => {
    serve();
    h.POST.mockResolvedValue(sent([V(4)]));
    await waitingTab();
    const d = await remindOne('Zainab M.');
    expect(within(d).getByRole('heading', { name: 'Send a reminder to Zainab?' }));
    expect(d).toHaveTextContent('Anyone who sends a video before this goes out won’t get it.');
    expect(d).toHaveTextContent('Email preview');
    expect(d).toHaveTextContent('A thank-you video for Yusuf?');
    expect(d).toHaveTextContent('Hi Zainab,');
    // Where "Edit this email" would point is the owner's call: not built.
    expect(within(d).queryByRole('link')).toBeNull();
    const before = listCalls();
    await user().click(within(d).getByRole('button', { name: 'Send to 1 mentee' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(posts()).toEqual([
      ['/api/v1/admin/thank-you-videos/remind', { body: { invite_ids: [V(4)] } }],
    ]);
    expect(await screen.findByText('Reminder sent to 1 mentee')).toBeInTheDocument();
    expect(listCalls()).toBeGreaterThan(before);
  });

  it('bulk: the checked rows, through the bar; the checks clear after', async () => {
    serve([ZAINAB, AMA]);
    h.POST.mockResolvedValue(sent([V(4), V(7)]));
    await waitingTab();
    await user().click(screen.getByRole('checkbox', { name: 'Select Zainab M.' }));
    await user().click(screen.getByRole('checkbox', { name: 'Select Ama K.' }));
    await user().click(screen.getByRole('button', { name: 'Send reminder to 2 mentees' }));
    const d = screen.getByRole('alertdialog');
    expect(within(d).getByRole('heading', { name: 'Send a reminder to 2 mentees?' }));
    await user().click(within(d).getByRole('button', { name: 'Send to 2 mentees' }));
    expect(await screen.findByText('Reminder sent to 2 mentees')).toBeInTheDocument();
    expect(posts()[0]![1]).toEqual({ body: { invite_ids: [V(4), V(7)] } });
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).toBeNull();
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
  });

  it('someone reminded in the last day is skipped, and said so; only the rest are sent', async () => {
    serve();
    h.POST.mockResolvedValue(sent([V(4)]));
    await waitingTab();
    await user().click(screen.getByRole('checkbox', { name: 'Select Zainab M.' }));
    await user().click(screen.getByRole('checkbox', { name: 'Select Kemi O.' }));
    await user().click(screen.getByRole('button', { name: 'Send reminder to 2 mentees' }));
    const d = screen.getByRole('alertdialog');
    expect(d).toHaveTextContent(
      'Kemi was reminded in the last day, so we’ll skip them. Automatic reminders count too.',
    );
    await user().click(within(d).getByRole('button', { name: 'Send to 1 mentee' }));
    await screen.findByText('Reminder sent to 1 mentee');
    expect(posts()[0]![1]).toEqual({ body: { invite_ids: [V(4)] } });
  });

  it('only people reminded in the last day: Nobody to remind, and nothing is sent', async () => {
    serve();
    await waitingTab();
    const d = await remindOne('Kemi O.');
    const send = within(d).getByRole('button', { name: 'Nobody to remind' });
    await user().click(send);
    expect(h.POST).not.toHaveBeenCalled();
  });

  it('sent and skipped for one reason: the toast counts both and says why', async () => {
    serve([ZAINAB, AMA]);
    h.POST.mockResolvedValue(sent([V(4)], [{ invite_id: V(7), reason: 'opted_out' }]));
    await waitingTab();
    await user().click(screen.getByRole('checkbox', { name: 'Select all mentees waiting' }));
    await user().click(screen.getByRole('button', { name: 'Send reminder to 2 mentees' }));
    await user().click(screen.getByRole('button', { name: 'Send to 2 mentees' }));
    expect(
      await screen.findByText(
        'Reminder sent to 1 mentee. 1 skipped. They turned off these emails.',
      ),
    ).toBeInTheDocument();
  });

  it('skipped for different reasons: the counts only', async () => {
    serve([ZAINAB, AMA, waiting(8, 'Musa', 'Idris', 'Ngozi')]);
    h.POST.mockResolvedValue(
      sent(
        [V(4)],
        [
          { invite_id: V(7), reason: 'no_contact' },
          { invite_id: V(8), reason: 'expired' },
        ],
      ),
    );
    await waitingTab();
    await user().click(screen.getByRole('checkbox', { name: 'Select all mentees waiting' }));
    await user().click(screen.getByRole('button', { name: 'Send reminder to 3 mentees' }));
    await user().click(screen.getByRole('button', { name: 'Send to 3 mentees' }));
    expect(await screen.findByText('Reminder sent to 1 mentee. 2 skipped.')).toBeInTheDocument();
  });

  it('none sent: the server’s reason, in our words', async () => {
    serve();
    h.POST.mockResolvedValue(sent([], [{ invite_id: V(4), reason: 'reminded_recently' }]));
    await waitingTab();
    const d = await remindOne('Zainab M.');
    await user().click(within(d).getByRole('button', { name: 'Send to 1 mentee' }));
    expect(
      await screen.findByText(
        'No reminder sent. Reminded in the last day, or an automatic reminder is due soon.',
      ),
    ).toBeInTheDocument();
  });

  it('503: reminders are off, said once in the confirm; it can be closed', async () => {
    serve();
    h.POST.mockResolvedValue(res({ type: '/problems/reminders-unavailable' }, 503));
    await waitingTab();
    const d = await remindOne('Zainab M.');
    await user().click(within(d).getByRole('button', { name: 'Send to 1 mentee' }));
    expect(
      await within(d).findByText('Reminders are switched off right now, so nothing was sent.'),
    ).toBeInTheDocument();
    await user().click(within(d).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('while it sends: busy, says to wait, and neither a second press nor Escape gets through', async () => {
    serve();
    let answer: (v: unknown) => void = () => {};
    h.POST.mockReturnValue(new Promise((r) => (answer = r)));
    await waitingTab();
    const d = await remindOne('Zainab M.');
    await user().click(within(d).getByRole('button', { name: 'Send to 1 mentee' }));
    const busy = within(d).getByRole('button', { name: 'Sending…' });
    expect(busy).toHaveAttribute('aria-busy', 'true');
    expect(d).toHaveTextContent('Sending can take up to a minute. Keep this page open.');
    expect(within(d).getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await user().click(busy);
    await user().keyboard('{Escape}');
    expect(screen.getByRole('alertdialog')).toBe(d);
    expect(posts()).toHaveLength(1);
    await act(async () => answer(sent([V(4)])));
    expect(await screen.findByText('Reminder sent to 1 mentee')).toBeInTheDocument();
  });

  it('Preview as user: refused in the browser, nothing sent', async () => {
    serve();
    h.previewing = true;
    await waitingTab();
    const d = await remindOne('Zainab M.');
    await user().click(within(d).getByRole('button', { name: 'Send to 1 mentee' }));
    expect(
      await within(d).findByText('That didn’t go through. Nothing changed, try again.'),
    ).toBeInTheDocument();
    expect(h.POST).not.toHaveBeenCalled();
  });
});
