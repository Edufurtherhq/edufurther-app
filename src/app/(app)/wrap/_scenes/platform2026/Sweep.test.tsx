import { render } from '@testing-library/react';
import { Sweep } from './Sweep';

const draw = (turn: number) =>
  render(
    <svg>
      <Sweep cx={50} cy={50} r={50} turn={turn}>
        <circle data-testid="c" cx="50" cy="50" r="40" />
      </Sweep>
    </svg>,
  ).container;

describe('Sweep', () => {
  it('draws nothing before it starts and everything, unclipped, once round', () => {
    expect(draw(0).querySelector('circle')).toBeNull();
    const full = draw(1);
    expect(full.querySelectorAll('circle')).toHaveLength(1);
    expect(full.querySelector('clipPath')).toBeNull();
  });

  it('turns the half-plane clips by transform: one half up to 180°, both past it', () => {
    const quarter = draw(0.25);
    expect(quarter.querySelectorAll('circle')).toHaveLength(1);
    expect(quarter.querySelector('rect[transform="rotate(90.00 50 50)"]')).not.toBeNull();
    const most = draw(0.75);
    expect(most.querySelectorAll('circle')).toHaveLength(2);
    expect(most.querySelector('rect[transform="rotate(270.00 50 50)"]')).not.toBeNull();
  });
});
