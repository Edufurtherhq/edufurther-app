import { render, screen } from '@testing-library/react';
import { ArchetypeMark, ArchetypeStamp } from './ArchetypeStamp';
import { STAMP_KEYS, stampKey } from './stampStyle';

const SIX = [
  { key: 'anchor', name: 'The Anchor', icon: 'anchor' },
  { key: 'trusted_guide', name: 'The Trusted Guide', icon: 'handshake' },
  { key: 'steady_hand', name: 'The Steady Hand', icon: 'event_repeat' },
  { key: 'all_rounder', name: 'The All-Rounder', icon: 'hub' },
  { key: 'wordsmith', name: 'The Wordsmith', icon: 'edit_note' },
  { key: 'pathfinder', name: 'The Pathfinder', icon: 'explore' },
];

/** The drawing inside the face (the double border is shared). */
const drawing = (el: HTMLElement) => el.querySelector('svg')!.innerHTML;

describe('ArchetypeStamp', () => {
  it.each(SIX)('$key: its own drawing, named by the archetype, nothing printed', (a) => {
    render(<ArchetypeStamp archetype={a} />);
    const stamp = screen.getByRole('img', { name: a.name });
    expect(stamp).toHaveAttribute('data-archetype', a.key);
    // The design prints no words on the stamp (the compass's N is part of the drawing).
    expect(stamp.textContent).toBe(a.key === 'pathfinder' ? 'N' : '');
    expect(stamp.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(stamp.querySelector('svg')).toHaveAttribute('viewBox', '0 0 200 240');
  });

  it('six different drawings on the one face', () => {
    const drawn = SIX.map((a) => {
      const { container, unmount } = render(<ArchetypeStamp archetype={a} />);
      const html = drawing(container.firstChild as HTMLElement);
      unmount();
      return html;
    });
    expect(new Set(drawn).size).toBe(6);
  });

  it('covers every archetype the backend sends', () => {
    expect([...STAMP_KEYS]).toEqual(SIX.map((a) => a.key));
  });

  it('an unknown key with an unknown glyph is drawn as the Anchor, still named', () => {
    render(
      <ArchetypeStamp
        archetype={{ key: 'bridge_builder', name: 'The Bridge Builder', icon: 'diversity_3' }}
      />,
    );
    const stamp = screen.getByRole('img', { name: 'The Bridge Builder' });
    expect(stamp).toHaveAttribute('data-archetype', 'anchor');
  });

  it('with no key, or an unknown one, the drawing follows the glyph', () => {
    expect(stampKey({ key: null, icon: 'edit_note' })).toBe('wordsmith');
    expect(stampKey({ key: 'bridge_builder', icon: 'hub' })).toBe('all_rounder');
    expect(stampKey({ key: null, icon: 'mail' })).toBe('anchor');
  });

  it('a known key wins over the glyph', () => {
    expect(stampKey({ key: 'pathfinder', icon: 'anchor' })).toBe('pathfinder');
  });

  it('no archetype: no stamp', () => {
    const { container } = render(<ArchetypeStamp archetype={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('decorative, or with no name: hidden from assistive tech', () => {
    const { container, rerender } = render(<ArchetypeStamp archetype={SIX[0]!} decorative />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    rerender(<ArchetypeStamp archetype={{ key: null, icon: 'anchor' }} />);
    expect(screen.queryByRole('img')).toBeNull();
  });
});

describe('ArchetypeMark', () => {
  it.each(SIX)("$key: the stamp's own drawing alone, in one ink, decorative", (a) => {
    const { container } = render(<ArchetypeMark archetype={a} size={40} />);
    const mark = container.querySelector('svg')!;
    expect(mark).toHaveAttribute('data-archetype', a.key);
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('width', '32');
    expect(mark).toHaveAttribute('height', '40');
    // No face and no double border: the drawing only, the same one the stamp draws.
    const { container: stamp } = render(<ArchetypeStamp archetype={a} />);
    expect(drawing(stamp)).toContain(mark.innerHTML);
    expect(mark.innerHTML).not.toContain('x="8"');
  });
});
