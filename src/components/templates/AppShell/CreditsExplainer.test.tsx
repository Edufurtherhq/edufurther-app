import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CreditsView } from '@/lib/utils/credits';
import { CreditsExplainer } from './CreditsExplainer';

const credits: CreditsView = {
  refundHours: null,
  left: 4,
  monthlyLeft: 3,
  monthlyTotal: 3,
  bonus: [{ count: 1, expires: false, expiresOn: null }],
  showMonthly: true,
  level: 3,
  resetsOn: 'Nov 1',
};

const phone = (on: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        media: query,
        matches: on && query === '(max-width: 767px)',
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );

afterEach(() => vi.restoreAllMocks());

describe('CreditsExplainer', () => {
  it('phones: the shared BottomSheet, named "Your credits": Close and "See my bookings", no "Got it"', async () => {
    phone(true);
    const onClose = vi.fn();
    render(<CreditsExplainer id="c" credits={credits} onClose={onClose} />);
    const sheet = screen.getByRole('dialog', { name: 'Your credits' });
    expect(within(sheet).getByRole('list', { name: 'Credits by type' })).toBeInTheDocument();
    expect(within(sheet).getByRole('link', { name: 'See my bookings' })).toBeInTheDocument();
    expect(within(sheet).queryByRole('button', { name: 'Got it' })).toBeNull();
    // The sheet's own close, as on every BottomSheet, takes focus first.
    const close = within(sheet).getByRole('button', { name: 'Close' });
    expect(close).toHaveFocus();
    await userEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('desktop: the popover under the pill, with no "Got it"', () => {
    phone(false);
    render(<CreditsExplainer id="c" credits={credits} onClose={vi.fn()} />);
    const panel = screen.getByRole('dialog', { name: 'Your credits' });
    expect(panel).toHaveFocus();
    expect(within(panel).queryByRole('button', { name: 'Got it' })).toBeNull();
    expect(within(panel).getByRole('link', { name: 'See my bookings' })).toBeInTheDocument();
  });

  describe('desktop: a modal dialog (WAI-ARIA dialog pattern)', () => {
    function Host({ onClose = vi.fn() }: { onClose?: () => void }) {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            4 credits
          </button>
          {open && (
            <CreditsExplainer
              id="c"
              credits={credits}
              onClose={() => {
                onClose();
                setOpen(false);
              }}
            />
          )}
        </>
      );
    }

    it('Escape closes it and focus goes back to the opener', async () => {
      phone(false);
      const onClose = vi.fn();
      render(<Host onClose={onClose} />);
      await userEvent.click(screen.getByRole('button', { name: '4 credits' }));
      expect(screen.getByRole('dialog', { name: 'Your credits' })).toHaveFocus();
      await userEvent.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByRole('button', { name: '4 credits' })).toHaveFocus();
    });

    it('the page behind stops scrolling while it is open', async () => {
      phone(false);
      document.body.style.overflow = 'scroll';
      render(<Host />);
      await userEvent.click(screen.getByRole('button', { name: '4 credits' }));
      expect(document.body.style.overflow).toBe('hidden');
      await userEvent.keyboard('{Escape}');
      expect(document.body.style.overflow).toBe('scroll');
    });

    it('Tab cycles inside: from the last control back to the first, Shift+Tab the other way', async () => {
      phone(false);
      // jsdom lays nothing out: every control counts as shown.
      vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body);
      render(<Host />);
      await userEvent.click(screen.getByRole('button', { name: '4 credits' }));
      const panel = screen.getByRole('dialog', { name: 'Your credits' });
      const first = within(panel).getByRole('button', { name: 'How credits work' });
      const last = within(panel).getByRole('link', { name: 'See my bookings' });
      last.focus();
      await userEvent.tab();
      expect(panel.contains(document.activeElement)).toBe(true);
      expect(document.activeElement).not.toBe(screen.getByRole('button', { name: '4 credits' }));
      first.focus();
      await userEvent.tab({ shift: true });
      expect(panel.contains(document.activeElement)).toBe(true);
    });
  });
});
