import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { admin, renderScreen, res } from '../../_test/adminHarness';
import { approved, V, wire } from './thankYouFixtures';

const h = vi.hoisted(() => ({ GET: vi.fn(), POST: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/admin/thank-you-videos' }));
vi.mock('@/lib/utils/replaceQuery', () => ({ pushQuery: vi.fn(), replaceQuery: vi.fn() }));
vi.mock('@/lib/api/data/http', () => ({ api: { GET: h.GET, POST: h.POST } }));
vi.mock('@/lib/api/data/viewer', () => ({ useViewer: () => admin() }));
// The API's 500-recipient limit, made 1 so two mentees are over it.
vi.mock('@/lib/config/adminCredits', async (orig) => ({
  ...(await orig<object>()),
  ADMIN_GRANT_RECIPIENTS_MAX: 1,
}));

const { ThankYouScreen } = await import('./ThankYouScreen');

const ROWS = [approved(1, 'Chiamaka', 'Okafor', 'Ada'), approved(2, 'Tunde', 'Bakare', 'Mariam')];

it('a bulk gift over the per-grant limit is off with the reason, and sends nothing', async () => {
  h.GET.mockImplementation(async (_p: string, init: { params: { query?: { status?: string } } }) =>
    res({
      data: init.params.query?.status === 'approved' ? ROWS : [wire({ id: V(9) })],
      next_cursor: null,
    }),
  );
  const user = userEvent.setup();
  renderScreen(<ThankYouScreen />);
  await screen.findByRole('table');
  await user.click(screen.getByRole('tab', { name: 'Approved' }));
  await screen.findByText('Tunde B.');
  await user.click(screen.getByRole('checkbox', { name: /select all/i }));
  const bar = screen.getByRole('button', { name: /^Give 3 credits to 2 mentees/ });
  expect(bar).toHaveAttribute('aria-disabled', 'true');
  expect(bar).toHaveAttribute(
    'title',
    'You can give to up to 1 mentees at a time. Clear some and try again.',
  );
  await user.click(bar);
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(h.POST).not.toHaveBeenCalled();
  // One row is still fine.
  expect(
    within(screen.getAllByText('Chiamaka O.')[0]!.closest('[role="row"]') as HTMLElement).getByRole(
      'button',
      { name: 'Give 3 credits to Chiamaka O.' },
    ),
  ).not.toHaveAttribute('aria-disabled', 'true');
});
