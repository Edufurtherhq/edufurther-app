import { fireEvent, render, screen } from '@testing-library/react';

const h = vi.hoisted(() => ({ search: '', replaceQuery: vi.fn() }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(h.search),
  usePathname: () => '/dashboard',
}));
vi.mock('@/lib/utils/replaceQuery', () => ({ replaceQuery: h.replaceQuery }));
// The dialog itself has its own tests: here, only what the URL hands it.
vi.mock('./_shell/WrapLetterDialog', () => ({
  WrapLetterDialog: (p: { year: number; entry: string; onClose: () => void }) => (
    <button type="button" onClick={p.onClose}>
      {`letter ${p.year} from ${p.entry}`}
    </button>
  ),
}));

const { WrapLetterFromUrl } = await import('./WrapLetterFromUrl');

describe('WrapLetterFromUrl (/dashboard?wrap=2026)', () => {
  it('nothing, and nothing loaded, without ?wrap', () => {
    h.search = 'tab=1';
    const { container } = render(<WrapLetterFromUrl userId="u1" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('opens the year asked for, from the email; closing takes the query off', async () => {
    h.search = 'wrap=2026&from=email';
    window.history.replaceState(null, '', '/dashboard?wrap=2026&from=email&tab=2');
    try {
      render(<WrapLetterFromUrl userId="u1" />);
      fireEvent.click(await screen.findByRole('button', { name: 'letter 2026 from email' }));
      expect(h.replaceQuery).toHaveBeenCalledWith('/dashboard?tab=2');
    } finally {
      window.history.replaceState(null, '', '/');
    }
  });
});
