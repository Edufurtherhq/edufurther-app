import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { Icon } from '../Icon/Icon';
import { IconTile } from './IconTile';

describe('IconTile', () => {
  it('a 40px blue rounded tile on its tint, hidden from screen readers, by default', () => {
    render(
      <IconTile data-testid="tile">
        <Icon name="school" />
      </IconTile>,
    );
    const tile = screen.getByTestId('tile');
    expect(tile).toHaveAttribute('aria-hidden', 'true');
    expect(tile).toHaveClass('tile');
    // The defaults are the stylesheet's: no attribute to ship.
    for (const a of ['data-size', 'data-shape', 'data-tone', 'data-ground', 'data-ring']) {
      expect(tile).not.toHaveAttribute(a);
    }
    expect(tile).toContainElement(screen.getByText('school'));
  });

  it('takes its size, shape, tone, ground and ring from props, and a placement class', () => {
    render(
      <IconTile
        data-testid="tile"
        size={48}
        shape="full"
        tone="success"
        ground="card"
        ring
        className="placed"
      >
        <Icon name="handshake" />
      </IconTile>,
    );
    const tile = screen.getByTestId('tile');
    expect(tile).toHaveClass('tile', 'placed');
    expect(tile).toHaveAttribute('data-size', '48');
    expect(tile).toHaveAttribute('data-shape', 'full');
    expect(tile).toHaveAttribute('data-tone', 'success');
    expect(tile).toHaveAttribute('data-ground', 'card');
    expect(tile).toHaveAttribute('data-ring');
  });

  it('an app is one tone: the white ringed tile comes with it', () => {
    render(
      <IconTile data-testid="tile" tone="app-green">
        <Icon name="videocam" />
      </IconTile>,
    );
    const tile = screen.getByTestId('tile');
    expect(tile).toHaveAttribute('data-tone', 'app-green');
    expect(tile).not.toHaveAttribute('data-ground');
    expect(tile).not.toHaveAttribute('data-ring');
  });

  it('stays visible when the caller names it with a role or a label', () => {
    render(
      <>
        <IconTile role="img" aria-label="Featured" tone="gold">
          <Icon name="star" />
        </IconTile>
        <IconTile data-testid="labelled" aria-label="Verified">
          <Icon name="verified" />
        </IconTile>
      </>,
    );
    const tile = screen.getByRole('img', { name: 'Featured' });
    expect(tile).not.toHaveAttribute('aria-hidden');
    expect(screen.getByTestId('labelled')).not.toHaveAttribute('aria-hidden');
  });

  it('an explicit aria-hidden still wins', () => {
    render(
      <IconTile data-testid="tile" aria-hidden={false}>
        <Icon name="star" label="Featured" />
      </IconTile>,
    );
    expect(screen.getByTestId('tile')).toHaveAttribute('aria-hidden', 'false');
  });

  it('passes a ref to its span', () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <IconTile ref={ref}>
        <Icon name="school" />
      </IconTile>,
    );
    expect(ref.current).toBeInstanceOf(HTMLSpanElement);
    expect(ref.current).toHaveClass('tile');
  });
});
