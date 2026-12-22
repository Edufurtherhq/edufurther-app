import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { Review } from '@/types/mentor';
import { ReviewItem } from './ReviewItem';

const meta: Meta<typeof ReviewItem> = {
  title: 'Molecules/ReviewItem',
  component: ReviewItem,
};
export default meta;
type Story = StoryObj;

const review: Review = {
  id: 'r1',
  author: 'Aladi P.',
  initials: 'AP',
  institution: 'University of Lagos',
  createdAt: '2026-11-02T10:00:00Z',
  rating: 4,
  topics: [{ slug: 'sop', name: 'Statement of purpose' }],
  sessionType: null,
  text: 'Clear, kind and practical. I left with a plan for every paragraph.',
};

/** Mentor Profile.dc.html: an item of the Reviews tab, the viewer's own and still editable. */
export const InTheList: Story = {
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <ReviewItem review={review} mine edit={{ until: '4:32 pm', onEdit: () => {} }} />
    </div>
  ),
};

/** ReviewModal.dc.html done step: the review as it will appear, before it is posted. */
export const Preview: Story = {
  render: () => (
    <div style={{ maxWidth: 480 }}>
      <ReviewItem
        look="preview"
        review={{
          author: 'Aladi P.',
          initials: 'AP',
          institution: 'University of Lagos · SOP review',
          rating: 5,
          text: review.text,
        }}
      />
    </div>
  ),
};
