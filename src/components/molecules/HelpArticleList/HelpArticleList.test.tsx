import { render, screen } from '@testing-library/react';
import { HelpArticleList } from './HelpArticleList';

const items = [
  {
    key: 'book',
    title: 'Book a session',
    href: '/help/articles/book',
    hasVideo: true,
    section: 'Booking a session',
  },
  {
    key: 'credits',
    title: 'How credits work',
    href: '/help/articles/credits',
    hasVideo: false,
    section: 'Credits',
  },
];

describe('HelpArticleList', () => {
  it('links each article and says which include a video', () => {
    render(<HelpArticleList items={items} variant="topic" />);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Book a session, includes a video' })).toHaveAttribute(
      'href',
      '/help/articles/book',
    );
    expect(screen.getByRole('link', { name: 'How credits work' })).toBeInTheDocument();
  });

  it('shows the topic only on a search result', () => {
    const { rerender } = render(<HelpArticleList items={items} variant="popular" />);
    expect(screen.queryByText('Credits')).toBeNull();
    rerender(<HelpArticleList items={items} variant="result" />);
    expect(screen.getByText('Credits')).toBeInTheDocument();
  });
});
