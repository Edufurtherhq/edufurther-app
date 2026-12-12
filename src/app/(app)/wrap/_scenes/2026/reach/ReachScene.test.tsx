import { render, screen } from '@testing-library/react';
import { mockCtl } from '../sceneTestKit';
import { ReachScene } from './ReachScene';

const ctl = mockCtl();

describe('ReachScene', () => {
  it('says the numbers the grid draws', () => {
    render(
      <ReachScene
        t={1}
        reduced={false}
        view={{ mentees: 21, returning: 6, layout: 'dots' }}
        ctl={ctl}
      />,
    );
    expect(
      screen.getByRole('img', { name: '21 mentees, 6 of whom came back' }),
    ).toBeInTheDocument();
    expect(screen.getByText('21')).toBeInTheDocument();
    expect(screen.getByText('6 came back')).toBeInTheDocument();
  });

  it('leaves out the returning line when nobody came back', () => {
    render(
      <ReachScene
        t={1}
        reduced={false}
        view={{ mentees: 9, returning: 0, layout: 'dots' }}
        ctl={ctl}
      />,
    );
    expect(screen.queryByText(/came back/)).not.toBeInTheDocument();
  });

  it('reduced motion is drawn at rest: the full count', () => {
    render(
      <ReachScene t={0} reduced view={{ mentees: 4, returning: 0, layout: 'cards' }} ctl={ctl} />,
    );
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: '4 mentee cards, Future 01 to Future 04' }),
    ).toBeInTheDocument();
  });
});
