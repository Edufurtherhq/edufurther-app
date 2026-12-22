import { render, screen } from '@testing-library/react';
import { MentorProof, MentorRating } from './MentorProof';

describe('MentorProof', () => {
  it('shows the rating when there are reviews', () => {
    render(<MentorProof rating={4.9} reviewCount={11} completedSessions={23} />);
    expect(screen.getByText('4.9')).toBeInTheDocument();
    expect(screen.getByText('(11 reviews)')).toBeInTheDocument();
    expect(screen.getByText('· 23 sessions')).toBeInTheDocument();
  });
  it('never shows an empty star rating for a new mentor', () => {
    render(<MentorProof rating={null} reviewCount={0} completedSessions={0} />);
    expect(screen.getByText('New mentor')).toBeInTheDocument();
    expect(screen.getByText(/No sessions yet/)).toBeInTheDocument();
    expect(screen.queryByText('0.0')).not.toBeInTheDocument();
  });
  it('a new mentor leads with the move when both countries are known (MentorCard.dc.html)', () => {
    const { rerender } = render(
      <MentorProof
        rating={null}
        reviewCount={0}
        completedSessions={1}
        originCountry="Nigeria"
        studyCountry="United States"
      />,
    );
    expect(screen.getByText(/Moved from Nigeria to the United States/)).toBeInTheDocument();
    rerender(
      <MentorProof
        rating={null}
        reviewCount={0}
        completedSessions={1}
        originCountry="Canada"
        studyCountry="Canada"
      />,
    );
    expect(screen.getByText(/1 session/)).toBeInTheDocument();
  });
  it('an established mentor without reviews is not "new" (backend reply #6)', () => {
    render(<MentorProof rating={null} reviewCount={0} completedSessions={12} />);
    expect(screen.getByText('No reviews yet')).toBeInTheDocument();
    expect(screen.queryByText('New mentor')).not.toBeInTheDocument();
  });
});

describe('MentorRating', () => {
  it('draws nothing without reviews, even with a rating', () => {
    const { container } = render(<MentorRating rating={4.5} reviewCount={0} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('as a button, opens what it is given', () => {
    const onClick = vi.fn();
    render(<MentorRating rating={4.86} reviewCount={1} onClick={onClick} />);
    const button = screen.getByRole('button', { name: /4\.9\s*\(1 review\)/ });
    button.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('score look: the score alone, read as out of 5', () => {
    render(<MentorRating rating={4.9} reviewCount={3} look="score" />);
    expect(screen.getByText('4.9')).toBeInTheDocument();
    expect(screen.queryByText(/review/)).toBeNull();
    expect(screen.getByText('out of 5')).toBeInTheDocument();
  });
});
