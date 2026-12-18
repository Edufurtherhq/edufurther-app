import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CopyLinkButton } from './CopyLinkButton';

const clip = (writeText: () => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

describe('CopyLinkButton', () => {
  it('copies the link and says so, politely, then settles back', async () => {
    const user = userEvent.setup();
    const write = vi.fn().mockResolvedValue(undefined);
    clip(write);
    render(<CopyLinkButton label="Copy share link for SOP" text="https://x.test/m?book=a" />);
    await user.click(screen.getByRole('button', { name: 'Copy share link for SOP' }));
    expect(write).toHaveBeenCalledWith('https://x.test/m?book=a');
    expect(await screen.findByRole('status')).toHaveTextContent('Link copied');
    await act(() => new Promise((r) => setTimeout(r, 1900)));
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('a refused clipboard says it couldn’t copy (never "copied")', async () => {
    const user = userEvent.setup();
    clip(() => Promise.reject(new Error('denied')));
    const onCopied = vi.fn();
    render(<CopyLinkButton label="Copy share link for SOP" text="u" onCopied={onCopied} />);
    await user.click(screen.getByRole('button', { name: 'Copy share link for SOP' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Couldn’t copy. Try again.');
    expect(onCopied).not.toHaveBeenCalled();
  });

  it('tells the page once the link is on the clipboard', async () => {
    const user = userEvent.setup();
    clip(vi.fn().mockResolvedValue(undefined));
    const onCopied = vi.fn();
    render(<CopyLinkButton label="Copy share link for SOP" text="u" onCopied={onCopied} />);
    await user.click(screen.getByRole('button', { name: 'Copy share link for SOP' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Link copied');
    expect(onCopied).toHaveBeenCalledOnce();
  });
  it('copies any text with its own glyph and words (Admin Sessions’ ID)', async () => {
    const user = userEvent.setup();
    const write = vi.fn().mockResolvedValue(undefined);
    clip(write);
    render(
      <CopyLinkButton
        label="Copy session ID"
        text="3f2a9b1c-5d4e-4f60-8a7b-1c2d3e4f5a6b"
        icon="content_copy"
        title="Copy session ID"
        copiedText="Session ID copied"
      />,
    );
    const button = screen.getByRole('button', { name: 'Copy session ID' });
    expect(button).toHaveAttribute('title', 'Copy session ID');
    expect(button).toHaveTextContent('content_copy');
    await user.click(button);
    expect(write).toHaveBeenCalledWith('3f2a9b1c-5d4e-4f60-8a7b-1c2d3e4f5a6b');
    expect(await screen.findByRole('status')).toHaveTextContent('Session ID copied');
  });
});
