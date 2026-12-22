import { render, screen } from '@testing-library/react';
import { MoveToMeetConfirm } from './MoveToMeetConfirm';

const show = (joined: boolean, sameWindow?: boolean) =>
  render(
    <MoveToMeetConfirm
      otherFirst="Amara"
      joined={joined}
      move={{ href: '/sessions/b1/meet', sameWindow }}
      onClose={() => {}}
    />,
  );
const button = (name: string) => screen.getByRole('button', { name });
const dialog = (name: string) => screen.getByRole('alertdialog', { name });

describe('MoveToMeetConfirm', () => {
  it('offers to stay only to someone in the call', () => {
    show(true);
    expect(button('Stay in the call')).toBeInTheDocument();
  });

  it('otherwise Not now, asked as a new tab', () => {
    show(false);
    expect(button('Not now')).toBeInTheDocument();
    expect(dialog('Move to Google Meet in a new tab?')).toBeInTheDocument();
  });

  it('in this window (the installed iPhone app), no new tab is promised', () => {
    show(false, true);
    expect(dialog('Move to Google Meet?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Move to Google Meet' })).not.toHaveAttribute('target');
  });
});
