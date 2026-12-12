import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { MinutesScene } from './MinutesScene';

describe('MinutesScene', () => {
  it('reads as one heading; the drawn figures are hidden from screen readers', () => {
    const { container } = render(
      <MinutesScene
        t={1}
        reduced={false}
        view={{ minutes: 6435, hours: 107, days: 4.5 }}
        ctl={mockCtl()}
      />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      '6,435 minutes of mentoring given. That’s 107 hours. Or 4½ days of nonstop mentoring.',
    );
    const count = container.querySelector<HTMLElement>('[style*="--wrap-fit"]')!;
    expect(count).toHaveTextContent('6,435');
    expect(count.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('says one hour and half a day in words, and no days line under half a day', () => {
    const { rerender } = render(
      <MinutesScene t={1} reduced view={{ minutes: 700, hours: 11, days: 0.5 }} ctl={mockCtl()} />,
    );
    expect(screen.getByText('Or half a day of nonstop mentoring.')).toBeInTheDocument();
    rerender(
      <MinutesScene t={1} reduced view={{ minutes: 70, hours: 1, days: 0 }} ctl={mockCtl()} />,
    );
    expect(screen.getByText('That’s 1 hour.')).toBeInTheDocument();
    expect(screen.queryByText(/nonstop/)).toBeNull();
  });

  it('reduced motion: the last frame at once', () => {
    render(
      <MinutesScene
        t={0}
        reduced
        view={{ minutes: 6435, hours: 107, days: 4.5 }}
        ctl={mockCtl()}
      />,
    );
    expect(screen.getByText('That’s 107 hours.')).toHaveStyle({ opacity: '1' });
    expect(screen.getByText('Or 4½ days of nonstop mentoring.')).toHaveStyle({ opacity: '1' });
  });
});
