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
    const video = screen.getByRole('link', { name: 'Book a session, includes a video' });
    expect(video).toHaveAttribute('href', '/help/articles/book');
    // The whole name is one aria-label; the visible text stays the title alone.
    expect(video).toHaveAttribute('aria-label', 'Book a session, includes a video');
    expect(video).toHaveTextContent('Book a session');
    expect(video).not.toHaveTextContent('includes a video');
    expect(video.querySelector('.sr-only')).toBeNull();
    expect(screen.getByRole('link', { name: 'How credits work' })).toBeInTheDocument();
  });

  it('shows the topic only on a search result', () => {
    const { rerender } = render(<HelpArticleList items={items} variant="popular" />);
    expect(screen.queryByText('Credits')).toBeNull();
    rerender(<HelpArticleList items={items} variant="result" />);
    expect(screen.getByText('Credits')).toBeInTheDocument();
  });
});
