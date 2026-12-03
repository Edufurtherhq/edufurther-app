import { fireEvent, render } from '@testing-library/react';
import { HiddenFileInput } from './HiddenFileInput';

describe('HiddenFileInput', () => {
  it('out of reach by itself: no tab stop, hidden from assistive tech, no capture', () => {
    const { container } = render(<HiddenFileInput accept="video/*" onFile={vi.fn()} />);
    const input = container.querySelector('input')!;
    expect(input).toHaveAttribute('type', 'file');
    expect(input).toHaveAttribute('accept', 'video/*');
    expect(input).toHaveAttribute('tabindex', '-1');
    expect(input).toHaveAttribute('aria-hidden', 'true');
    expect(input).not.toHaveAttribute('capture');
  });

  it('hands over the picked file, and clears itself so the same file fires again', () => {
    const onFile = vi.fn();
    const { container } = render(<HiddenFileInput accept=".pdf" onFile={onFile} />);
    const input = container.querySelector('input')!;
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onFile).toHaveBeenCalledTimes(2);
    expect(onFile).toHaveBeenCalledWith(file);
    expect(input.value).toBe('');
  });

  it('a cancelled picker calls nothing', () => {
    const onFile = vi.fn();
    const { container } = render(<HiddenFileInput accept=".pdf" onFile={onFile} />);
    fireEvent.change(container.querySelector('input')!, { target: { files: [] } });
    expect(onFile).not.toHaveBeenCalled();
  });
});
