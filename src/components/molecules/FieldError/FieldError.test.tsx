import { render, screen } from '@testing-library/react';
import { FieldError } from './FieldError';

describe('FieldError', () => {
  it('one announced line, with the id the field points at', () => {
    render(<FieldError id="e1">Enter a valid email address.</FieldError>);
    const alerts = screen.getAllByRole('alert');
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent('Enter a valid email address.');
    expect(alerts[0]).toHaveAttribute('id', 'e1');
  });

  it('live={false}: the same line, no alert (a live region says it)', () => {
    render(
      <FieldError id="e2" live={false}>
        We couldn’t save it.
      </FieldError>,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('We couldn’t save it.').closest('p')).toHaveAttribute('id', 'e2');
  });
});
