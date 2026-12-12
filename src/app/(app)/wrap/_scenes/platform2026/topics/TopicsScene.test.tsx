import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { TopicsScene } from './TopicsScene';

const topics = [
  { slug: 'document-preparation', name: 'Document review', pct: 72 },
  { slug: 'scholarships-financial-aid', name: 'Scholarship & funding guidance', pct: 9 },
  { slug: 'school-selection', name: 'School selection', pct: 7 },
];

describe('TopicsScene', () => {
  it('reads as one heading; the drawing is hidden from screen readers', () => {
    const { container } = render(
      <TopicsScene t={1} reduced={false} view={{ topics }} ctl={mockCtl()} />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'What mentees needed most. Most booked: Document review, 72%. Number 2: Scholarship & funding guidance, 9%. Number 3: School selection, 7%.',
    );
    expect(screen.getByText('review')).toBeInTheDocument();
    expect(screen.getByText('description')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
  });

  it('gives a topic the map doesn’t know the generic glyph', () => {
    render(
      <TopicsScene
        t={1}
        reduced
        view={{ topics: [{ slug: 'something-new', name: 'Something new', pct: 40 }] }}
        ctl={mockCtl()}
      />,
    );
    expect(screen.getByText('lightbulb')).toBeInTheDocument();
  });

  it('reduced motion: the last frame at once', () => {
    render(<TopicsScene t={0} reduced view={{ topics }} ctl={mockCtl()} />);
    expect(screen.getByText('9%')).toBeInTheDocument();
    expect(screen.getByText('School selection').parentElement!.parentElement).toHaveStyle({
      opacity: '1',
    });
  });
});
