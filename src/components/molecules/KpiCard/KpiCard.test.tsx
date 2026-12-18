import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KpiCard } from './KpiCard';

describe('KpiCard', () => {
  it('shows a value, unit and trend', () => {
    render(
      <KpiCard
        label="Hours of guidance"
        value="9"
        unit="hrs"
        trend={{ text: '+1.5 hrs this month', icon: 'trending_up', tone: 'positive' }}
      />,
    );
    expect(screen.getByText('9')).toBeInTheDocument();
    expect(screen.getByText('hrs')).toBeInTheDocument();
    expect(screen.getByText('+1.5 hrs this month')).toBeInTheDocument();
  });

  it('holds the trend row while it loads, and drops the placeholder once it lands', () => {
    const { container, rerender } = render(<KpiCard label="Sessions" value="12" trendPending />);
    // The Skeleton bone: decorative, hidden from assistive tech.
    const bone = () => container.querySelector('[class*="block"]');
    expect(bone()).toHaveAttribute('aria-hidden');
    expect(screen.queryByText(/this month/)).not.toBeInTheDocument();
    rerender(
      <KpiCard
        label="Sessions"
        value="12"
        trendPending
        trend={{ text: '+1 this month', icon: 'trending_up', tone: 'positive' }}
      />,
    );
    expect(screen.getByText('+1 this month')).toBeInTheDocument();
    expect(bone()).toBeNull();
  });

  it('shows "No data yet" for a null value, and hides the unit', () => {
    render(<KpiCard label="Hours of guidance" value={null} unit="hrs" />);
    expect(screen.getByText('No data yet')).toBeInTheDocument();
    expect(screen.queryByText('hrs')).not.toBeInTheDocument();
  });

  it('a link with an href is a page link', () => {
    render(
      <KpiCard
        label="Missed · 90 days"
        value="1"
        link={{ label: 'View missed', href: '/bookings?tab=history&filter=missed' }}
      />,
    );
    expect(screen.getByRole('link', { name: 'View missed' })).toHaveAttribute(
      'href',
      '/bookings?tab=history&filter=missed',
    );
  });

  it('colours the figure by valueTone, but never the "No data yet" line', () => {
    const { rerender } = render(<KpiCard label="Missed" value="2" valueTone="danger" />);
    expect(screen.getByText('2').className).toMatch(/danger/);
    rerender(<KpiCard label="Missed" value={null} valueTone="danger" />);
    expect(screen.getByText('No data yet').className).not.toMatch(/danger/);
  });

  it('calls the link handler', async () => {
    const onClick = vi.fn();
    render(<KpiCard label="Mentors met" value="8" link={{ label: 'View mentors', onClick }} />);
    await userEvent.click(screen.getByRole('button', { name: 'View mentors' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('shows an info tooltip on the label when given (Mentor Dashboard)', async () => {
    const hint = 'Sessions marked complete since you joined';
    render(<KpiCard label="Sessions completed" value="2" info={hint} />);
    const trigger = screen.getByRole('button', { name: hint });
    // Closed until asked — not a hover-only native title this time.
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
    await userEvent.hover(trigger);
    expect(screen.getByText(hint)).toBeVisible();
  });
});

describe('KpiCard sm (Admin Analytics tile) and a note', () => {
  it('draws the compact tile with its change line', () => {
    render(
      <KpiCard
        size="sm"
        label="Requests"
        value="302"
        trend={{ text: '+7.5%', tone: 'positive' }}
      />,
    );
    expect(screen.getByText('302').closest('div')?.parentElement).toHaveClass('sm');
    expect(screen.getByText('+7.5%')).toHaveClass('positive');
  });

  it('a note is a plain line under the figure, not a trend', () => {
    render(<KpiCard size="sm" label="Spent" value="271" note="56% of granted" />);
    const note = screen.getByText('56% of granted');
    expect(note).toHaveClass('note');
    expect(note).not.toHaveClass('trend');
  });

  it('a status has an icon and a tone, alongside the trend and above the note', () => {
    render(
      <KpiCard
        size="sm"
        label="Delivery rate"
        value="61.8%"
        trend={{ text: '−22.3 pts', tone: 'negative' }}
        status={{
          text: 'Off target: more than 35% missed (Q1 2027)',
          icon: 'warning',
          tone: 'negative',
        }}
        note="Of the sessions due."
      />,
    );
    const status = screen.getByText('Off target: more than 35% missed (Q1 2027)');
    expect(status).toHaveClass('note', 'status', 'negative');
    expect(status.querySelector('[aria-hidden]')).toHaveTextContent('warning');
    expect(screen.getByText('−22.3 pts')).toHaveClass('trend');
    const note = screen.getByText('Of the sessions due.');
    expect(status.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('KpiCard as a button (admin summary)', () => {
  it('is one named button that runs onClick', async () => {
    const onClick = vi.fn();
    render(
      <KpiCard
        size="lg"
        label="At risk"
        value="1"
        valueTone="danger"
        note="Show-up rate under 50%"
        onClick={onClick}
        ariaLabel="At risk: 1. Open Approved"
      />,
    );
    const card = screen.getByRole('button', { name: 'At risk: 1. Open Approved' });
    expect(card).toHaveClass('lg', 'action');
    await userEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('pressed makes it a toggle with the selected look; unset, it is a plain button', async () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <KpiCard
        size="sm"
        label="No-show"
        value="9"
        onClick={onClick}
        ariaLabel="No-show: 9"
        pressed
      />,
    );
    const tile = screen.getByRole('button', { name: 'No-show: 9' });
    expect(tile).toHaveAttribute('aria-pressed', 'true');
    expect(tile).toHaveClass('pressed');
    rerender(
      <KpiCard
        size="sm"
        label="No-show"
        value="9"
        onClick={onClick}
        ariaLabel="No-show: 9"
        pressed={false}
      />,
    );
    expect(tile).toHaveAttribute('aria-pressed', 'false');
    expect(tile).not.toHaveClass('pressed');
    rerender(
      <KpiCard size="sm" label="No-show" value="9" onClick={onClick} ariaLabel="No-show: 9" />,
    );
    expect(tile).not.toHaveAttribute('aria-pressed');
  });

  it('a warning note is amber', () => {
    render(
      <KpiCard
        size="sm"
        label="Awaiting approval"
        value="3"
        note="3 expire within 2 h"
        noteTone="warning"
      />,
    );
    expect(screen.getByText('3 expire within 2 h')).toHaveClass('note', 'noteWarning');
  });

  it('without onClick it is not a button', () => {
    render(<KpiCard label="Sessions" value="3" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
