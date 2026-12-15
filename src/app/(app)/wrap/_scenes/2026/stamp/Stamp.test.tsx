import { render, screen } from '@testing-library/react';
import { stampDrop } from '../frame';
import { BADGE_KEYS, badgeKey, sparkle } from './badgeArt';
import { Stamp } from './Stamp';

const ART = <circle data-testid="scene-art" cx="90" cy="110" r="10" />;

const draw = (badge: string | null, icon: 'star' | null = null) =>
  render(
    <Stamp
      name="Founding Mentor"
      sub="Joined 2024"
      face="gold"
      nameSize="kicker"
      figure="1"
      tilt={-3}
      drop={stampDrop(1)}
      art={ART}
      icon={icon}
      badge={badge}
    />,
  );

describe('Stamp: the designer’s badges (Archetypes.dc.html)', () => {
  it.each(BADGE_KEYS)('%s draws its own face and drawing, named at the top', (key) => {
    const { container } = draw(key, 'star');
    const face = container.querySelector('[data-badge]');
    expect(face).toHaveAttribute('data-badge', key);
    // Its drawing, not the scene's art, the glyph or stamp 1's figure.
    expect(screen.queryByTestId('scene-art')).not.toBeInTheDocument();
    expect(container.querySelector('svg')?.childElementCount).toBe(1);
    expect(container.querySelectorAll('svg path, svg rect').length).toBeGreaterThan(3);
    expect(screen.queryByText('1')).not.toBeInTheDocument();
    expect(screen.queryByText('star')).not.toBeInTheDocument();
    // One name, read out with its line; the drawing is decorative.
    expect(screen.getByText('Founding Mentor')).toBeInTheDocument();
    expect(screen.getByText('Joined 2024')).toHaveClass('sr-only');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('an unknown key keeps today’s stamp: the scene art, the figure and the drawn line', () => {
    const { container } = draw('golden_owl');
    expect(container.querySelector('[data-badge]')).toBeNull();
    expect(container.querySelector('[data-face="gold"]')).toBeInTheDocument();
    expect(screen.getByTestId('scene-art')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('Joined 2024')).not.toHaveClass('sr-only');
  });

  it('a v1 letter (no key) with a glyph keeps the glyph', () => {
    const { container } = draw(null, 'star');
    expect(container.querySelector('[data-badge]')).toBeNull();
    expect(screen.getByText('star')).toBeInTheDocument();
  });

  it('knows exactly the ten keys the server sends', () => {
    expect(BADGE_KEYS).toHaveLength(10);
    expect(badgeKey('midweek_mvp')).toBe('midweek_mvp');
    expect(badgeKey('class_of_2026')).toBeNull();
    expect(badgeKey(undefined)).toBeNull();
  });

  it('draws the board’s own sparkle paths', () => {
    expect(sparkle(42, 173, 7)).toBe(
      'M42,166 C42.84,171.04 43.96,172.16 49,173 C43.96,173.84 42.84,174.96 42,180 C41.16,174.96 40.04,173.84 35,173 C40.04,172.16 41.16,171.04 42,166 Z',
    );
    expect(sparkle(104, 78, 3.5)).toBe(
      'M104,74.5 C104.42,77.02 104.98,77.58 107.5,78 C104.98,78.42 104.42,78.98 104,81.5 C103.58,78.98 103.02,78.42 100.5,78 C103.02,77.58 103.58,77.02 104,74.5 Z',
    );
  });
});
