import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Review } from '@/types/mentor';
import { ReviewItem } from './ReviewItem';

const review: Review = {
  id: 'r1',
  author: 'Aladi P.',
  initials: 'AP',
  institution: 'University of Lagos',
  createdAt: '2026-11-02T10:00:00Z',
  rating: 4,
  topics: [{ slug: 'sop', name: 'Statement of purpose' }],
  sessionType: null,
  text: 'Clear, kind and practical.',
};

describe('ReviewItem', () => {
  it('list: author, one star image, the date, its tags and the text', () => {
    render(<ReviewItem review={review} mine />);
    expect(screen.getByText('Aladi P.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Rated 4 out of 5' })).toBeInTheDocument();
    expect(screen.getByRole('article').querySelector('time')).toHaveAttribute(
      'datetime',
      review.createdAt,
    );
    expect(screen.getByText('Statement of purpose')).toBeInTheDocument();
    expect(screen.getByText('Your review')).toBeInTheDocument();
    expect(screen.getByText('Clear, kind and practical.')).toBeInTheDocument();
  });

  it('list: Edit while it is still editable', async () => {
    const onEdit = vi.fn();
    render(<ReviewItem review={review} edit={{ until: '4:32 pm', onEdit }} />);
    expect(screen.getByText('Editable until 4:32 pm')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Edit\s?your review$/ }));
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it('preview: the review as it will appear, framed, with no date or tags yet', () => {
    render(
      <ReviewItem
        look="preview"
        review={{
          author: 'Aladi P.',
          initials: 'AP',
          institution: 'University of Lagos · SOP review',
          rating: 5,
          text: 'Clear, kind and practical.',
        }}
      />,
    );
    const article = screen.getByRole('article');
    expect(article.className).toMatch(/preview/);
    expect(screen.getByText('University of Lagos · SOP review')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Rated 5 out of 5' })).toBeInTheDocument();
    expect(article.querySelector('time')).toBeNull();
    expect(screen.queryByText('Your review')).toBeNull();
  });
});
