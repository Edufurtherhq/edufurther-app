import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RequestDetailView } from './RequestDetailView';
import { detail } from './requests.fixtures';

const base = {
  voted: false,
  onVote: vi.fn(),
  onComment: vi.fn(async () => true),
  backHref: '/help/requests',
  onRetry: vi.fn(),
  timeZone: 'UTC',
};

describe('RequestDetailView', () => {
  it('loading, then error (with Try again and the way back)', async () => {
    const { rerender } = render(<RequestDetailView {...base} status="loading" />);
    expect(screen.getByRole('status', { name: 'Loading the request' })).toBeInTheDocument();
    rerender(<RequestDetailView {...base} status="error" />);
    expect(screen.getByRole('heading', { name: 'We couldn’t load this request' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Feature requests' })).toHaveAttribute(
      'href',
      '/help/requests',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(base.onRetry).toHaveBeenCalled();
  });

  it('missing: says so and leads back to the list', () => {
    render(<RequestDetailView {...base} status="missing" />);
    expect(screen.getByRole('heading', { name: 'We couldn’t find that request' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'See all requests' })).toHaveAttribute(
      'href',
      '/help/requests',
    );
  });

  it('content: title, status, when, what was asked, and the comments (Team tagged)', () => {
    render(<RequestDetailView {...base} status="ready" data={detail()} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Remind me by WhatsApp' })).toBeVisible();
    expect(screen.getByText('Under review')).toBeVisible();
    expect(screen.getByText('New feature · Sessions · Requested Nov 2')).toBeVisible();
    expect(screen.getByText('Email is easy to miss.')).toBeVisible();
    expect(screen.getByRole('heading', { name: '2 comments' })).toBeVisible();
    const [member, team] = screen.getAllByRole('listitem');
    expect(within(member!).queryByText('Team')).toBeNull();
    expect(within(team!).getByText('Team')).toBeVisible();
    expect(within(team!).getByText('Thanks, we are looking at it.')).toBeVisible();
  });

  it('a comment is text, never HTML', () => {
    const d = detail();
    d.comments = [{ ...d.comments[0]!, body: '<img src=x onerror=alert(1)>' }];
    render(<RequestDetailView {...base} status="ready" data={d} />);
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeVisible();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });

  it('no comments yet: asks why it matters', () => {
    render(<RequestDetailView {...base} status="ready" data={detail({ comments: [] })} />);
    expect(screen.getByText('No comments yet. Add why this matters to you.')).toBeVisible();
  });

  it('Add a comment: under 3 characters says so and posts nothing; then posts and empties', async () => {
    render(<RequestDetailView {...base} status="ready" data={detail()} />);
    const box = screen.getByRole('textbox', { name: 'Add a comment' });
    await userEvent.type(box, 'ok');
    await userEvent.click(screen.getByRole('button', { name: 'Post comment' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Write at least 3 characters.');
    expect(box).toHaveFocus();
    expect(base.onComment).not.toHaveBeenCalled();
    await userEvent.type(box, ' then');
    await userEvent.click(screen.getByRole('button', { name: 'Post comment' }));
    expect(base.onComment).toHaveBeenCalledWith('ok then');
    expect(box).toHaveValue('');
  });

  it('not writable here: no vote, no comment box', () => {
    render(<RequestDetailView {...base} status="ready" data={detail({ writable: false })} />);
    expect(screen.getByRole('button', { name: /Vote for/ })).toBeDisabled();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('the vote reports a press', async () => {
    render(<RequestDetailView {...base} status="ready" data={detail()} voted />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Remove your vote for Remind me by WhatsApp. 17 votes' }),
    );
    expect(base.onVote).toHaveBeenCalled();
  });
});
