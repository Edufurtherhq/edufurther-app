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
