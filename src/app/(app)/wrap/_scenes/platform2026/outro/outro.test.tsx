import { render, screen } from '@testing-library/react';
import { wrap } from '@/styles/wrap';
import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { mockCtl } from '../../2026/sceneTestKit';
import { resolvePlatformScenes } from '../../index';
import { PLATFORM_2026 } from '../registry';
import { OutroScene } from './OutroScene';
import { outroFrame, selectOutro } from './outroFrame';

describe('outro scene', () => {
  it('toasts the year after the edition, and always plays last', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    expect(selectOutro(w)).toEqual({ next: 2027 });
    expect(resolvePlatformScenes(PLATFORM_2026, w).at(-1)?.key).toBe('outro');
  });

  it('starts empty and ends with everything shown', () => {
    expect(Object.values(outroFrame(0)).filter((v) => v !== 0)).toEqual([20, 0.7]);
    expect(outroFrame(1)).toEqual({
      frameOpacity: 1,
      raysOpacity: 1,
      kickerOpacity: 1,
      leadOpacity: 1,
      leadY: 0,
      yearOpacity: 1,
      yearScale: 1,
      lineOpacity: 1,
      logoOpacity: 1,
    });
  });

  it('reads as one heading; reduced motion: the last frame, the rays still', () => {
    const { container, rerender } = render(
      <OutroScene t={0} reduced view={{ next: 2027 }} ctl={mockCtl()} />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Thank you, mentors and mentees. Here’s to 2027. Let’s get further, together.',
    );
    expect(screen.getByText('2027')).toHaveStyle({ opacity: '1' });
    const rays = () => container.querySelector<HTMLElement>(`.${wrap.raysDisc}`)!;
    expect(rays()).not.toHaveClass(wrap.rays!);
    rerender(<OutroScene t={1} reduced={false} view={{ next: 2027 }} ctl={mockCtl()} />);
    expect(rays()).toHaveClass(wrap.rays!);
  });
});
