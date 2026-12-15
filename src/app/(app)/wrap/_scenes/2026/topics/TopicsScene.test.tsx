import { fireEvent, render, screen } from '@testing-library/react';
import { goodness, mockCtl } from '../sceneTestKit';
import { ANSWER_MS, TopicsScene } from './TopicsScene';
import { selectTopics } from './topicsFrame';

const view = selectTopics(goodness());

describe('TopicsScene', () => {
  it('a wrong pick: marks the guess in the real ranking and restarts the timeline', () => {
    const ctl = mockCtl();
    const { rerender } = render(<TopicsScene t={1} reduced={false} view={view} ctl={ctl} />);
    fireEvent.click(screen.getByRole('button', { name: 'Interview prep' }));
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: true });
    expect(ctl.answer).toHaveBeenCalledWith('interview-preparation', { correct: false });
    expect(ctl.setMode).toHaveBeenCalledWith('dwell', ANSWER_MS);

    rerender(<TopicsScene t={1} reduced={false} view={view} ctl={ctl} />);
    expect(screen.getByText('Not quite. You guessed interview prep.')).toHaveFocus();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByText('Your guess').closest('li')).toHaveTextContent('Interview prep');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('the right pick is "You knew it."', () => {
    const ctl = mockCtl();
    render(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    fireEvent.click(screen.getByRole('button', { name: 'Document preparation' }));
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: false });
    expect(screen.getByText('You knew it.')).toBeInTheDocument();
  });

  it('lists the options A to Z, not by rank', () => {
    render(<TopicsScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      expect.stringContaining('Document preparation'),
      expect.stringContaining('Interview prep'),
      expect.stringContaining('Scholarships & funding'),
      expect.stringContaining('School & program selection'),
      expect.stringContaining('Test prep'),
    ]);
  });

  it('reads the whole question while it is still being typed', () => {
    render(<TopicsScene t={0.1} reduced={false} view={view} ctl={mockCtl()} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Last guess. What do you think people needed your help with most this year?',
    );
  });

  it('going back after a pick opens on the ranking, the pick kept as its slug', () => {
    const ctl = mockCtl();
    ctl.answered.mockImplementation((key) =>
      key === 'topics' ? 'interview-preparation' : undefined,
    );
    render(<TopicsScene t={1} reduced={false} view={view} ctl={ctl} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Your guess').closest('li')).toHaveTextContent('Interview prep');
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: true });
    expect(ctl.setMode).toHaveBeenCalledWith('dwell', ANSWER_MS);
    expect(ctl.answer).not.toHaveBeenCalled();
  });
});
