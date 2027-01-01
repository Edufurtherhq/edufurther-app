import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TabPanel } from './TabPanel';

describe('TabPanel', () => {
  it('selected: a tabpanel labelled by its tab', () => {
    render(
      <>
        <button id="p-tab">Tab</button>
        <TabPanel id="p" active>
          Body
        </TabPanel>
      </>,
    );
    expect(screen.getByRole('tabpanel', { name: 'Tab' })).toHaveTextContent('Body');
  });

  const panel = (active: boolean, keepMounted: boolean) => (
    <TabPanel id="p" active={active} keepMounted={keepMounted}>
      <input aria-label="Draft" />
    </TabPanel>
  );

  it('not kept: in the page only while selected', () => {
    const { rerender } = render(panel(true, false));
    rerender(panel(false, false));
    expect(document.getElementById('p')).toBeNull();
  });

  it('kept: not in the page until first selected, then hidden with what it holds', async () => {
    const { rerender } = render(panel(false, true));
    expect(document.getElementById('p')).toBeNull();
    rerender(panel(true, true));
    await userEvent.type(screen.getByRole('textbox', { name: 'Draft' }), 'half-written');
    rerender(panel(false, true));
    expect(document.getElementById('p')).toHaveAttribute('hidden');
    expect(screen.queryByRole('tabpanel')).toBeNull();
    rerender(panel(true, true));
    expect(screen.getByRole('textbox', { name: 'Draft' })).toHaveValue('half-written');
  });

  it('passes other div props through (tabIndex for a panel with nothing focusable)', () => {
    render(
      <>
        <button id="p-tab">Tab</button>
        <TabPanel id="p" active tabIndex={0}>
          Text only
        </TabPanel>
      </>,
    );
    expect(screen.getByRole('tabpanel', { name: 'Tab' })).toHaveAttribute('tabindex', '0');
  });
});
