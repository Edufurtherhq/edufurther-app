import { render, screen, within } from '@testing-library/react';
import { UpdateRow } from './UpdateRow';

const row = (props: Partial<Parameters<typeof UpdateRow>[0]> = {}) =>
  render(
    <ul>
      <UpdateRow
        dateLabel="Dec 3"
        dateTime="2026-12-03T09:00:00Z"
        tone="progress"
        tagLabel="New"
        title="Unread chats on Messages"
        summary="The Messages badge now counts chats with something new."
        {...props}
      />
    </ul>,
  );

describe('UpdateRow', () => {
  it('shows the date as a time, the tag, the title as a heading and the line', () => {
    row();
    const item = screen.getByRole('listitem');
    expect(within(item).getByText('Dec 3').tagName).toBe('TIME');
    expect(within(item).getByText('Dec 3')).toHaveAttribute('datetime', '2026-12-03T09:00:00Z');
    expect(within(item).getByText('New')).toHaveClass('progress');
    expect(
      within(item).getByRole('heading', { level: 3, name: 'Unread chats on Messages' }),
    ).toBeInTheDocument();
    expect(within(item).getByText(/counts chats with something new/)).toBeInTheDocument();
    expect(within(item).queryByText('New for you')).toBeNull();
    expect(item).not.toHaveClass('unseen');
  });

  it('new for you: tinted and says so', () => {
    row({ newForYou: true });
    expect(screen.getByText('New for you')).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveClass('unseen');
  });

  it('no date: plain text, no time element; no line: nothing empty drawn', () => {
    row({ dateTime: undefined, dateLabel: '', summary: '' });
    expect(document.querySelector('time')).toBeNull();
    expect(document.querySelector('p')).toBeNull();
  });
});
