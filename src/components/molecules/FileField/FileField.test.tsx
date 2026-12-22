import { render, screen } from '@testing-library/react';
import { FileField } from './FileField';

describe('FileField describedBy', () => {
  it('adds the outside line to the hint (and to its own error)', () => {
    render(
      <>
        <FileField
          label="Upload your CV"
          fileName={null}
          status="error"
          error="That file is over 5 MB."
          describedBy="refused"
          onFile={vi.fn()}
        />
        <p id="refused">Check your answer, then send again.</p>
      </>,
    );
    const input = screen.getByLabelText('Upload your CV');
    expect(input).toHaveAccessibleDescription(/PDF or Word/);
    expect(input).toHaveAccessibleDescription(/That file is over 5 MB\./);
    expect(input).toHaveAccessibleDescription(/Check your answer, then send again\./);
  });
});
