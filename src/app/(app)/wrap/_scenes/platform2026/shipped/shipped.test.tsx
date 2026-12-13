import { render, screen, within } from '@testing-library/react';
import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { mockCtl } from '../../2026/sceneTestKit';
import { resolvePlatformScenes } from '../../index';
import { PLATFORM_2026 } from '../registry';
import { ShippedScene } from './ShippedScene';
import { selectShipped, shippedFrame, shippedIcon } from './shippedFrame';

describe('shipped scene', () => {
  it('reads the team’s period and list; a glyph the font lacks gets a tick', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    w.content.shipped = [
      { icon: 'construction', name: ' Platform rebuild ' },
      { icon: 'not_a_glyph', name: 'Scholarship finder' },
      { icon: 'chat', name: ' ' },
    ];
    expect(selectShipped(w)).toEqual({
      period: 'Aug - Nov 2026',
      items: [
        { icon: 'construction', name: 'Platform rebuild' },
        { icon: 'check_circle', name: 'Scholarship finder' },
      ],
    });
    expect(shippedIcon('travel_explore')).toBe('travel_explore');
  });

  it('skips the scene with no list', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    const keys = () => resolvePlatformScenes(PLATFORM_2026, w).map((s) => s.key);
    expect(keys()).toContain('shipped');
    w.content.shipped = [];
    expect(keys()).not.toContain('shipped');
  });

  it('slides the rows in one by one; all in place at the end', () => {
    const start = shippedFrame(0, 3);
    expect(start.headOpacity).toBe(0);
    expect(start.rows.every((r) => r.opacity === 0 && r.x === 80)).toBe(true);
    const end = shippedFrame(1, 3);
    expect(end).toMatchObject({ headOpacity: 1, headY: 0 });
    expect(end.rows.every((r) => r.opacity === 1 && r.x === 0)).toBe(true);
  });

  it('reads as a heading and a list; reduced motion shows every row at once', () => {
    render(
      <ShippedScene
        t={0}
        reduced
        view={{
          period: 'Aug - Nov 2026',
          items: [
            { icon: 'construction', name: 'Platform rebuild' },
            { icon: 'chat', name: 'Messages' },
          ],
        }}
        ctl={mockCtl()}
      />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Aug - Nov 2026. And we rebuilt EduFurther from the ground up.',
    );
    const list = screen.getByRole('list', { name: 'What we shipped' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows.map((r) => r.textContent)).toEqual([
      'constructionPlatform rebuild',
      'chatMessages',
    ]);
    expect(rows[0]).toHaveAttribute('data-first');
    rows.forEach((r) => expect(r).toHaveStyle({ opacity: '1' }));
  });

  it('with no period, no kicker', () => {
    render(
      <ShippedScene
        t={1}
        reduced={false}
        view={{ period: null, items: [{ icon: 'chat', name: 'Messages' }] }}
        ctl={mockCtl()}
      />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      /^And we rebuilt EduFurther from the ground up\.$/,
    );
  });
});
