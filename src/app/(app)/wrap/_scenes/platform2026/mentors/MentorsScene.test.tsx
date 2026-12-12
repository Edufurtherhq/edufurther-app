import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { MentorsScene } from './MentorsScene';

const view = {
  mentors: 17,
  countries: ['Canada', 'United Kingdom', 'Atlantis'],
  pins: [
    { code: 'CA', name: 'Canada', x: 165, y: 440 },
    { code: 'GB', name: 'United Kingdom', x: 330, y: 418 },
  ],
  more: 1,
};

describe('MentorsScene', () => {
  it('reads as one heading naming every country, pinned or not', () => {
    render(<MentorsScene t={1} reduced={false} view={view} ctl={mockCtl()} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      '17 mentors gave their time, mentoring from all over the world: Canada, United Kingdom and Atlantis. Different time zones. One mission.',
    );
  });

  it('pins each placed country and counts the rest in a pill', () => {
    render(<MentorsScene t={1} reduced={false} view={view} ctl={mockCtl()} />);
    expect(screen.getByText('Canada').parentElement).toHaveStyle({
      left: '165.0px',
      top: '440.0px',
    });
    expect(screen.getByText('+1 more')).toBeInTheDocument();
  });

  it('reduced motion: the last frame, the globe still', () => {
    render(<MentorsScene t={0} reduced view={{ ...view, more: 0 }} ctl={mockCtl()} />);
    expect(screen.getByText('Different time zones. One mission.')).toHaveStyle({ opacity: '1' });
    expect(screen.getByText('United Kingdom').parentElement).toHaveStyle({ opacity: '1' });
    expect(screen.queryByText(/more$/)).toBeNull();
  });
});
