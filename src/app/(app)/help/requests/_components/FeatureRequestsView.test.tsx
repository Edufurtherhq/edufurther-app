import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FeatureRequestsView } from './FeatureRequestsView';
import { REQUESTS } from './requests.fixtures';

const base = {
  sort: 'top' as const,
  onSort: vi.fn(),
  voted: new Set(['dark-mode']),
  onVote: vi.fn(),
  hrefFor: (k: string) => `/help/requests/${k}`,
  onRequest: vi.fn(),
  onRetry: vi.fn(),
};

describe('FeatureRequestsView', () => {
  it('loading: a skeleton announced as loading, no sort yet', () => {
    render(<FeatureRequestsView {...base} status="loading" />);
    expect(screen.getByRole('status', { name: 'Loading feature requests' })).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('error comes before empty: no "No requests yet", and Try again retries', async () => {
    render(<FeatureRequestsView {...base} status="error" requests={[]} />);
    expect(
      screen.getByRole('heading', { name: 'We couldn’t load feature requests' }),
    ).toBeVisible();
    expect(screen.queryByText('No requests yet')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(base.onRetry).toHaveBeenCalled();
  });

  it('empty: asks for the first request', async () => {
    render(<FeatureRequestsView {...base} status="ready" requests={[]} />);
    expect(screen.getByRole('heading', { name: 'No requests yet' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Request a feature' }));
    expect(base.onRequest).toHaveBeenCalled();
  });

  it('content: one row per request, with its status, category, comments and link', () => {
    render(<FeatureRequestsView {...base} status="ready" requests={REQUESTS} />);
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    const first = within(rows[0]!);
    expect(first.getByRole('link', { name: /Remind me by WhatsApp/ })).toHaveAttribute(
      'href',
      '/help/requests/remind-me-by-whatsapp',
    );
    expect(first.getByText('Under review')).toBeVisible();
    expect(first.getByText('Sessions')).toBeVisible();
    expect(first.getByText('2 comments')).toBeVisible();
    // No area set: no area line, and ProductLift's own Bug/Feature never show.
    expect(within(rows[2]!).queryByText(/^(Bug|Feature)$/)).toBeNull();
    expect(within(rows[2]!).getByText('1 comment')).toBeVisible();
  });

  it('the vote shows this member’s votes and reports the request pressed', async () => {
    render(<FeatureRequestsView {...base} status="ready" requests={REQUESTS} />);
    expect(
      screen.getByRole('button', { name: 'Remove your vote for Dark mode. 9 votes' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(
      screen.getByRole('button', { name: 'Vote for Remind me by WhatsApp. 17 votes' }),
    );
    expect(base.onVote).toHaveBeenCalledWith(REQUESTS[0]);
  });

  it('sort: Most votes and Newest, as DS chips', async () => {
    render(<FeatureRequestsView {...base} status="ready" requests={REQUESTS} />);
    expect(screen.getByRole('radio', { name: 'Most votes' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Newest' }));
    expect(base.onSort).toHaveBeenCalledWith('new');
  });
});
