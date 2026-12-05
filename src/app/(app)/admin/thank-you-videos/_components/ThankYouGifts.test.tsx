import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { admin, renderScreen, res } from '../../_test/adminHarness';
import { approved, U, V, waiting, wire } from './thankYouFixtures';

const h = vi.hoisted(() => ({ GET: vi.fn(), POST: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/admin/thank-you-videos' }));
vi.mock('@/lib/utils/replaceQuery', () => ({ pushQuery: vi.fn(), replaceQuery: vi.fn() }));
vi.mock('@/lib/api/data/http', () => ({ api: { GET: h.GET, POST: h.POST } }));
vi.mock('@/lib/api/data/viewer', () => ({ useViewer: () => admin() }));
// The list's check after an unsure gift, in a test's time rather than a minute.
vi.mock('@/lib/api/data/adminThankYou', async (orig) => ({
  ...(await orig<object>()),
  REMIND_CATCH_UP_MS: 1500,
}));

const { ThankYouScreen } = await import('./ThankYouScreen');

const CHIAMAKA = approved(1, 'Chiamaka', 'Okafor', 'Ada');
const TUNDE = approved(2, 'Tunde', 'Bakare', 'Mariam');
// Her account was deleted: nobody to give to.
const PEACE = approved(3, 'Peace', 'Danjuma', 'Ada', { mentee_id: null });
// Chiamaka again, for a second mentor: one gift per mentee.
const CHIAMAKA_AGAIN = approved(5, 'Chiamaka', 'Okafor', 'Kunle', { mentee_id: U(1) });
const ZAINAB = waiting(4, 'Zainab', 'Musa', 'Yusuf');

const listFor = (status: string | undefined, rows: unknown[]) =>
  status === 'invited' ? [ZAINAB] : status === 'approved' ? rows : [wire({ id: V(9) })];
function serve(rows = [CHIAMAKA, TUNDE, PEACE]) {
  h.GET.mockImplementation(async (_p: string, init: { params: { query?: { status?: string } } }) =>
    res({ data: listFor(init.params.query?.status, rows), next_cursor: null }),
  );
}
const granted = (ids: string[], unresolved: string[] = []) =>
  res({ granted: ids, unresolved, quantity: 3 });
const grants = () => h.POST.mock.calls.filter(([p]) => p === '/api/v1/admin/credits');
const bodyOf = (i: number) => (grants()[i]![1] as { body: unknown }).body;
const keyOf = (i: number) =>
  (grants()[i]![1] as { params: { header: Record<string, string> } }).params.header[
    'Idempotency-Key'
  ];

const user = () => userEvent.setup();
const rowOf = (name: string) =>
  screen.getAllByText(name)[0]!.closest('[role="row"]') as HTMLElement;
async function approvedTab() {
  renderScreen(<ThankYouScreen />);
  await screen.findByRole('table');
  await user().click(screen.getByRole('tab', { name: 'Approved' }));
  await screen.findByText('Tunde B.');
}
async function giveOne(name: string) {
  await user().click(
    within(rowOf(name)).getByRole('button', { name: `Give 3 credits to ${name}` }),
  );
  return screen.getByRole('alertdialog');
}

beforeEach(() => {
  h.GET.mockReset();
  h.POST.mockReset();
});

describe('Thank-you videos: giving credits', () => {
  it('one row: the confirm names them; Give sends 3 with the note, toasts, focus returns', async () => {
    serve();
    h.POST.mockResolvedValue(granted([U(1)]));
    await approvedTab();
    const d = await giveOne('Chiamaka O.');
    expect(within(d).getByRole('heading', { name: 'Give 3 credits to Chiamaka?' }));
    expect(d).toHaveTextContent(
      /They can use them right away\. Added credits reset with the rest on/,
    );
    await user().click(within(d).getByRole('button', { name: 'Give to 1 mentee' }));
    expect(await screen.findByText('Chiamaka got 3 credits.')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(bodyOf(0)).toEqual({ user_ids: [U(1)], quantity: 3, note: 'Thank-you video' });
    expect(keyOf(0)).toEqual(expect.any(String));
    await waitFor(() =>
      expect(document.activeElement).toBe(
        within(rowOf('Chiamaka O.')).getByRole('button', { name: 'Give 3 credits to Chiamaka O.' }),
      ),
    );
  });

  it('the button sits on the row without opening the review', async () => {
    serve();
    await approvedTab();
    await giveOne('Tunde B.');
    expect(screen.getAllByRole('alertdialog')).toHaveLength(1);
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Give 3 credits to Tunde?');
  });

  it('a deleted account: the row’s button is off and says why', async () => {
    serve();
    await approvedTab();
    const off = within(rowOf('Peace D.')).getByRole('button', {
      name: 'Give 3 credits to Peace D.',
    });
    expect(off).toHaveAttribute('aria-disabled', 'true');
    expect(off).toHaveAccessibleDescription(
      'Their account was deleted, so there’s nobody to give credits to.',
    );
    await user().click(off);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('bulk: select all, the deleted account skipped and said so, one request for the rest', async () => {
    serve();
    h.POST.mockResolvedValue(granted([U(1), U(2)]));
    await approvedTab();
    await user().click(screen.getByRole('checkbox', { name: 'Select all approved videos' }));
    // The bar counts mentees it can give to, as the confirm does.
    await user().click(screen.getByRole('button', { name: 'Give 3 credits to 2 mentees' }));
    const d = screen.getByRole('alertdialog');
    expect(within(d).getByRole('heading', { name: 'Give 3 credits to 2 mentees?' }));
    expect(d).toHaveTextContent('Skipping 1: their account was deleted.');
    await user().click(within(d).getByRole('button', { name: 'Give to 2 mentees' }));
    expect(await screen.findByText('2 mentees got 3 credits.')).toBeInTheDocument();
    expect(grants()).toHaveLength(1);
    expect(bodyOf(0)).toEqual({ user_ids: [U(1), U(2)], quantity: 3, note: 'Thank-you video' });
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).toBeNull();
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('tabpanel')));
  });

  it('only deleted accounts checked: the bar’s action is off and says why', async () => {
    serve();
    await approvedTab();
    await user().click(screen.getByRole('checkbox', { name: 'Select Peace D.' }));
    const bar = screen.getByRole('region', { name: 'Bulk actions' });
    const off = within(bar).getByRole('button', { name: 'Give 3 credits' });
    expect(off).toHaveAttribute('aria-disabled', 'true');
    expect(off).toHaveAccessibleDescription(
      'Their accounts were deleted, so there’s nobody to give credits to.',
    );
    await user().click(off);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(grants()).toHaveLength(0);
  });

  it('two videos from one mentee: one gift', async () => {
    serve([CHIAMAKA, CHIAMAKA_AGAIN, TUNDE]);
    h.POST.mockResolvedValue(granted([U(1), U(2)]));
    await approvedTab();
    await user().click(screen.getByRole('checkbox', { name: 'Select all approved videos' }));
    await user().click(screen.getByRole('button', { name: 'Give 3 credits to 2 mentees' }));
    const d = screen.getByRole('alertdialog');
    expect(within(d).getByRole('heading', { name: 'Give 3 credits to 2 mentees?' }));
    await user().click(within(d).getByRole('button', { name: 'Give to 2 mentees' }));
    await screen.findByText('2 mentees got 3 credits.');
    expect(bodyOf(0)).toMatchObject({ user_ids: [U(1), U(2)] });
    // Her second video's check clears too: nothing is left to give her again.
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).toBeNull();
    expect(grants()).toHaveLength(1);
  });

  it('an account the server couldn’t find is named in the toast', async () => {
    serve();
    h.POST.mockResolvedValue(granted([U(1)], [U(2)]));
    await approvedTab();
    await user().click(screen.getByRole('checkbox', { name: 'Select Chiamaka O.' }));
    await user().click(screen.getByRole('checkbox', { name: 'Select Tunde B.' }));
    await user().click(screen.getByRole('button', { name: 'Give 3 credits to 2 mentees' }));
    await user().click(screen.getByRole('button', { name: 'Give to 2 mentees' }));
    const toast = await screen.findByText(
      'Chiamaka got 3 credits. We couldn’t find an account for Tunde, so they got none.',
    );
    // Not the whole job: no success tick.
    expect(toast).not.toHaveTextContent('check_circle');
  });

  it('a full gift toasts with the success tick', async () => {
    serve();
    h.POST.mockResolvedValue(granted([U(1)]));
    await approvedTab();
    const d = await giveOne('Chiamaka O.');
    await user().click(within(d).getByRole('button', { name: 'Give to 1 mentee' }));
    expect(await screen.findByText('Chiamaka got 3 credits.')).toHaveTextContent('check_circle');
  });

  it('a 404 from the server itself is the plain failure, not “nobody found”', async () => {
    serve();
    h.POST.mockResolvedValue(res({}, 404));
    await approvedTab();
    const d = await giveOne('Chiamaka O.');
    await user().click(within(d).getByRole('button', { name: 'Give to 1 mentee' }));
    expect(
      await within(d).findByText('That didn’t go through. Nothing changed, try again.'),
    ).toBeInTheDocument();
  });

  it('nobody found: said in the confirm, nothing given', async () => {
    serve();
    h.POST.mockResolvedValue(granted([], [U(1)]));
    await approvedTab();
    const d = await giveOne('Chiamaka O.');
    await user().click(within(d).getByRole('button', { name: 'Give to 1 mentee' }));
    expect(
      await within(d).findByText(
        'We couldn’t find any of their accounts, so no credits were given.',
      ),
    ).toBeInTheDocument();
  });

  it('a refusal says nothing changed; a new press is a new attempt', async () => {
    serve();
    h.POST.mockResolvedValueOnce(res({}, 422));
    h.POST.mockResolvedValue(granted([U(1)]));
    await approvedTab();
    const d = await giveOne('Chiamaka O.');
    await user().click(within(d).getByRole('button', { name: 'Give to 1 mentee' }));
    expect(
      await within(d).findByText('That didn’t go through. Nothing changed, try again.'),
    ).toBeInTheDocument();
    await user().click(within(d).getByRole('button', { name: 'Give to 1 mentee' }));
    await screen.findByText('Chiamaka got 3 credits.');
    expect(keyOf(1)).not.toBe(keyOf(0));
  });

  it('no answer: locked, Give off for them until the list checks again', async () => {
    serve();
    h.POST.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await approvedTab();
    await user().click(screen.getByRole('checkbox', { name: 'Select Chiamaka O.' }));
    await user().click(screen.getByRole('checkbox', { name: 'Select Tunde B.' }));
    await user().click(screen.getByRole('button', { name: 'Give 3 credits to 2 mentees' }));
    const d = screen.getByRole('alertdialog');
    await user().click(within(d).getByRole('button', { name: 'Give to 2 mentees' }));
    expect(
      await within(d).findByText(
        'We couldn’t confirm the credits went through. We’re checking the list. Look at their credit history in a minute before you give again.',
      ),
    ).toBeInTheDocument();
    const again = within(d).getByRole('button', { name: 'Give to 2 mentees' });
    expect(again).toBeDisabled();
    await user().click(again);
    expect(grants()).toHaveLength(1);
    await user().click(within(d).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    // A changed pick can't re-grant under a new key: their Give is off, row and bar.
    const CHECKING = 'We’re checking whether the last gift went through. Try again in a minute.';
    const row = within(rowOf('Chiamaka O.')).getByRole('button', {
      name: 'Give 3 credits to Chiamaka O.',
    });
    expect(row).toHaveAttribute('aria-disabled', 'true');
    expect(row).toHaveAccessibleDescription(CHECKING);
    await user().click(screen.getByRole('checkbox', { name: 'Select Tunde B.' }));
    const bar = within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', {
      name: 'Give 3 credits',
    });
    expect(bar).toHaveAttribute('aria-disabled', 'true');
    expect(bar).toHaveAccessibleDescription(CHECKING);
    // Once the list has been read again, Give is back.
    await waitFor(() => expect(row).not.toHaveAttribute('aria-disabled'), { timeout: 6000 });
  });
});

describe('Thank-you videos: gifts leave the other tabs as they were', () => {
  it('the Waiting tab still reminds, with no credits button', async () => {
    serve();
    h.POST.mockResolvedValue(res({ sent: [V(4)], skipped: [] }));
    renderScreen(<ThankYouScreen />);
    await screen.findByRole('table');
    await user().click(screen.getByRole('tab', { name: 'Waiting for video' }));
    await screen.findByText('Zainab M.');
    expect(screen.queryByRole('button', { name: /^Give 3 credits/ })).toBeNull();
    await user().click(screen.getByRole('checkbox', { name: 'Select all mentees waiting' }));
    await user().click(screen.getByRole('button', { name: 'Send reminder to 1 mentee' }));
    await user().click(screen.getByRole('button', { name: 'Send to 1 mentee' }));
    expect(await screen.findByText('Reminder sent to 1 mentee')).toBeInTheDocument();
    expect(grants()).toHaveLength(0);
  });

  it('To review has no boxes and no credits button', async () => {
    serve();
    renderScreen(<ThankYouScreen />);
    await screen.findByRole('table');
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Give 3 credits/ })).toBeNull();
  });
});
