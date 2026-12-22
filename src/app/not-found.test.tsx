import { render, screen } from '@testing-library/react';
import { ERROR_PAGE } from '@/lib/copy/errorPage';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/nowhere',
  useSearchParams: () => new URLSearchParams(),
}));

import NotFound from './not-found';
import { renderWithClient } from '@/test-utils/query';

describe('not-found', () => {
  it('draws the 404 even with no query client: Next renders it without the root layout for an unknown server action', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { name: ERROR_PAGE.notFound.title })).toBeInTheDocument();
    // No viewer to ask: one way home, a full page load.
    expect(screen.getByRole('link', { name: ERROR_PAGE.actions.site })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('inside the app (the usual case): uses the client already there, never a second one', () => {
    const { qc: client } = renderWithClient(<NotFound />);
    expect(screen.getByRole('heading', { name: ERROR_PAGE.notFound.title })).toBeInTheDocument();
    // The viewer's /me query lives in the app's client, not a stray one.
    expect(client.getQueryCache().getAll().length).toBeGreaterThan(0);
  });
});
