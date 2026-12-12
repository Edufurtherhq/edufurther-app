import { render, screen } from '@testing-library/react';
import { goodness, mockCtl } from '../sceneTestKit';
import { ArchetypeScene } from './ArchetypeScene';
import { selectArchetype } from './archetypeFrame';

describe('ArchetypeScene', () => {
  it('names the archetype and its line; the stamp art is decoration', () => {
    const { container } = render(
      <ArchetypeScene t={1} reduced view={selectArchetype(goodness())} ctl={mockCtl()} />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('The Anchor');
    expect(screen.getByText('Your EduFurther 2026 mentor signature')).toBeInTheDocument();
    expect(
      screen.getByText('You’re the steady presence the whole community leans on.'),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('[aria-hidden="true"] svg').length).toBeGreaterThan(0);
    // The shared stamp, decorative here: the heading and sentence name it.
    expect(container.querySelector('[data-archetype="anchor"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });
});
