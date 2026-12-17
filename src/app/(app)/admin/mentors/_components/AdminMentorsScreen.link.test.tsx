import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { admin, h, renderScreen, res, serveFromStore } from './screenHarness';

// ?mentor=<id>, from Analytics' Least reliable mentors.
const nav = vi.hoisted(() => ({ params: new URLSearchParams('mentor=m-fa') }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => nav.params,
  usePathname: () => '/admin/mentors',
}));
const replaceQuery = vi.hoisted(() => vi.fn());
vi.mock('@/lib/utils/replaceQuery', () => ({ replaceQuery }));
vi.mock('@/lib/api/data/http', async () => {
  const { h } = await import('./screenHarness');
  return {
    api: {
      GET: (...a: unknown[]) => h.GET(...a),
      POST: (...a: unknown[]) => h.POST(...a),
    },
  };
});
vi.mock('@/lib/api/data/viewer', async () => {
  const { h } = await import('./screenHarness');
  return { useViewer: () => h.viewer };
});
const { AdminMentorsScreen } = await import('./AdminMentorsScreen');

beforeEach(async () => {
  h.viewer = admin();
  h.GET.mockReset();
  replaceQuery.mockReset();
  await serveFromStore();
});

describe('AdminMentorsScreen: ?mentor=', () => {
  it('opens that mentor’s drawer on their own tab, then drops the param', async () => {
    renderScreen(<AdminMentorsScreen />);
    expect(await screen.findByRole('dialog', { name: 'Femi Ade' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: /^Inactive/, hidden: true })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    );
    expect(replaceQuery).toHaveBeenCalledWith('/admin/mentors');
  });

  it('a mentor we can’t load: an error toast on the list, no drawer, the param dropped', async () => {
    await serveFromStore({ '/api/v1/admin/mentors/{user_id}': () => res(null, 404) });
    renderScreen(<AdminMentorsScreen />);
    expect(
      await screen.findByText('We couldn’t open that mentor. Find them in the list.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(replaceQuery).toHaveBeenCalledWith('/admin/mentors');
  });

  it('a tab chosen before the mentor loads drops the param, so a reload opens nothing', async () => {
    await serveFromStore({ '/api/v1/admin/mentors/{user_id}': () => new Promise(() => {}) });
    const user = userEvent.setup();
    renderScreen(<AdminMentorsScreen />);
    await user.click(await screen.findByRole('tab', { name: /^Approved/ }));
    await waitFor(() => expect(replaceQuery).toHaveBeenCalledWith('/admin/mentors'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
