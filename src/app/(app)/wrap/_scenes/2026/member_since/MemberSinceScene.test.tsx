import { render, screen } from '@testing-library/react';
import { goodness, mockCtl } from '../sceneTestKit';
import { selectMemberSince } from './memberSinceFrame';
import { MemberSinceScene } from './MemberSinceScene';

const view = selectMemberSince(goodness());

describe('MemberSinceScene', () => {
  it('counts the all-time figures in, from the letter', () => {
    render(<MemberSinceScene t={0.45} reduced={false} view={view} ctl={mockCtl()} />);
    expect(screen.getByRole('heading', { name: /friday in september 2024\./i })).toBeInTheDocument();
    for (const n of ['27', '50', '96']) expect(screen.getByText(n)).toBeInTheDocument();
  });

  it('reduced motion draws its end: stamp 1 and its captions, the label whole', () => {
    render(<MemberSinceScene t={0} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getByRole('heading', { name: 'So this belongs to you.' })).toBeInTheDocument();
    expect(screen.getByText('Founding mentor')).toBeInTheDocument();
    expect(screen.getByText('Est. 2024')).toBeInTheDocument();
    expect(screen.getByText('Stamp 1 of 3', { selector: '.sr-only' })).toBeInTheDocument();
    expect(
      screen.getByText('You were here from the very first year of EduFurther.'),
    ).toBeInTheDocument();
  });

  it('without a stamp 1 it shows the figures only', () => {
    render(
      <MemberSinceScene t={0.45} reduced={false} view={{ ...view, stamp: null }} ctl={mockCtl()} />,
    );
    expect(screen.queryByText('So this belongs')).not.toBeInTheDocument();
  });
});
