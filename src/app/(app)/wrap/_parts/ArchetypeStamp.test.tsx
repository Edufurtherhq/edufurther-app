import { render, screen } from '@testing-library/react';
import { ArchetypeStamp } from './ArchetypeStamp';
import { STAMP_KEYS, stampKey } from './stampStyle';

const SIX = [
  { key: 'anchor', name: 'The Anchor', icon: 'anchor', word: 'Anchor' },
  { key: 'trusted_guide', name: 'The Trusted Guide', icon: 'handshake', word: 'Guide' },
  { key: 'steady_hand', name: 'The Steady Hand', icon: 'event_repeat', word: 'Steady' },
  { key: 'all_rounder', name: 'The All-Rounder', icon: 'hub', word: 'All-Rounder' },
  { key: 'wordsmith', name: 'The Wordsmith', icon: 'edit_note', word: 'Wordsmith' },
  { key: 'pathfinder', name: 'The Pathfinder', icon: 'explore', word: 'Pathfinder' },
];

describe('ArchetypeStamp', () => {
  it.each(SIX)('$key: its colours, glyph, year line and word, named by the archetype', (a) => {
    render(<ArchetypeStamp archetype={a} year={2026} size="lg" />);
    const stamp = screen.getByRole('img', { name: a.name });
    expect(stamp).toHaveAttribute('data-archetype', a.key);
    expect(stamp).toHaveTextContent('EduFurther 2026');
    expect(stamp).toHaveTextContent(a.word);
    // The glyph is decorative: the stamp's name says what it is.
    expect(screen.getByText(a.icon)).toHaveAttribute('aria-hidden', 'true');
  });

  it('covers every archetype the backend sends', () => {
    expect([...STAMP_KEYS]).toEqual(SIX.map((a) => a.key));
  });

  it('an unknown key with an unknown glyph is drawn as the Anchor, its word from the name', () => {
    render(
      <ArchetypeStamp
        archetype={{ key: 'bridge_builder', name: 'The Bridge Builder', icon: 'diversity_3' }}
        year={2026}
        size="lg"
      />,
    );
    const stamp = screen.getByRole('img', { name: 'The Bridge Builder' });
    expect(stamp).toHaveAttribute('data-archetype', 'anchor');
    expect(stamp).toHaveTextContent('Bridge Builder');
  });

  it('with no key, or an unknown one, the colours follow the glyph', () => {
    expect(stampKey({ key: null, icon: 'edit_note' })).toBe('wordsmith');
    expect(stampKey({ key: 'bridge_builder', icon: 'hub' })).toBe('all_rounder');
    expect(stampKey({ key: null, icon: 'mail' })).toBe('anchor');
  });

  it('a known key wins over the glyph', () => {
    expect(stampKey({ key: 'pathfinder', icon: 'anchor' })).toBe('pathfinder');
  });

  it('a glyph the icon font lacks falls back, never drawn as its name', () => {
    render(
      <ArchetypeStamp
        archetype={{ key: 'anchor', name: 'The Anchor', icon: 'not_a_glyph' }}
        year={2026}
        size="sm"
        fallbackIcon="mail"
      />,
    );
    expect(screen.queryByText('not_a_glyph')).toBeNull();
    expect(screen.getByText('mail')).toBeInTheDocument();
  });

  it('no archetype: no stamp', () => {
    const { container } = render(<ArchetypeStamp archetype={null} year={2026} size="lg" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('small: the face and glyph only, no words', () => {
    render(<ArchetypeStamp archetype={SIX[4]!} year={2026} size="sm" />);
    const stamp = screen.getByRole('img', { name: 'The Wordsmith' });
    expect(stamp).not.toHaveTextContent('EduFurther');
    expect(stamp).not.toHaveTextContent('Wordsmith');
    expect(stamp).toHaveTextContent('edit_note');
  });

  it('decorative, or with no name: hidden from assistive tech', () => {
    const { container, rerender } = render(
      <ArchetypeStamp archetype={SIX[0]!} year={2026} size="lg" decorative />,
    );
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    rerender(<ArchetypeStamp archetype={{ key: null, icon: 'anchor' }} year={2026} size="sm" />);
    expect(screen.queryByRole('img')).toBeNull();
  });
});
