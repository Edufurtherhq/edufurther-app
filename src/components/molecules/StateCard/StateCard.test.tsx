import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoadError, StateCard } from './StateCard';

describe('StateCard', () => {
  it('shows the state and its buttons', () => {
    render(
      <StateCard
        illustration="search-results"
        title="No results"
        body="Try other words."
        actions={<button type="button">Request a feature</button>}
      />,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'No results' })).toBeInTheDocument();
    expect(screen.getByText('Try other words.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Request a feature' })).toBeInTheDocument();
  });
});

describe('LoadError', () => {
  it('retries, and shows busy while it does', async () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <LoadError
        title="Help isn’t loading"
        body="Try again."
        retryLabel="Try again"
        onRetry={onRetry}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(
      <LoadError
        title="Help isn’t loading"
        body="Try again."
        retryLabel="Try again"
        onRetry={onRetry}
        retrying
      />,
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveAttribute('aria-busy', 'true');
  });
});

describe('StateCard live', () => {
  it('off by default; on, the card is one alert (title and body read once)', () => {
    const { rerender } = render(
      <LoadError
        title="We couldn’t load matches"
        body="Try again."
        retryLabel="Try again"
        onRetry={vi.fn()}
      />,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    rerender(
      <LoadError
        live
        title="We couldn’t load matches"
        body="Try again."
        retryLabel="Try again"
        onRetry={vi.fn()}
      />,
    );
    const alerts = screen.getAllByRole('alert');
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent('We couldn’t load matches');
    expect(alerts[0]).toHaveTextContent('Try again.');
  });
});

describe('LoadError compact, one line (a dashboard card)', () => {
  it('the title alone, announced, then Try again (busy while it retries)', () => {
    render(
      <LoadError
        compact
        title="We couldn’t load your next session."
        retryLabel="Try again"
        onRetry={vi.fn()}
        retrying
      />,
    );
    const alert = screen.getByRole('alert');
    expect(alert.querySelectorAll('p')).toHaveLength(1);
    expect(alert).toHaveTextContent('We couldn’t load your next session.');
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveAttribute('aria-busy', 'true');
  });
});

describe('LoadError compact, live={false}', () => {
  it('honours an explicit false: no alert, the line and Try again still drawn', () => {
    render(
      <LoadError
        compact
        live={false}
        title="We couldn’t load this session"
        retryLabel="Try again"
        onRetry={vi.fn()}
      />,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('We couldn’t load this session')).toBeInTheDocument();
  });
});

describe('LoadError compact (an admin drawer)', () => {
  it('no illustration or heading: an announced bold line, the body and Try again', async () => {
    const onRetry = vi.fn();
    const { container } = render(
      <LoadError
        compact
        title="We couldn’t load this session"
        body="Check your connection and try again."
        retryLabel="Try again"
        onRetry={onRetry}
      />,
    );
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('We couldn’t load this session');
    expect(alert).toHaveTextContent('Check your connection and try again.');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(container.querySelector('svg, img')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('LoadError retryRef and onTint', () => {
  it('hands Try again to a screen that moves focus to it', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <LoadError
        compact
        title="We couldn’t load your dates."
        retryLabel="Try again"
        onRetry={vi.fn()}
        retryRef={ref}
      />,
    );
    expect(ref.current).toBe(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('on a tint: the same state, one heading, no alert unless asked', () => {
    render(
      <LoadError
        onTint
        title="We couldn’t open this file"
        body="Try again."
        retryLabel="Try again"
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByRole('heading', { name: 'We couldn’t open this file' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
