'use client';

import { forwardRef } from 'react';

type HiddenFileInputProps = {
  accept: string;
  /** A picked file. Cancelling the picker calls nothing. */
  onFile: (file: File) => void;
  id?: string;
  /** How it is hidden; visually hidden by default. */
  className?: string;
};

/**
 * The file picker a visible control opens (`ref.current.click()`): out of the
 * tab order and the accessibility tree, since the control that opens it is the
 * one people reach. Cleared after every pick, so picking the same file again
 * (after a refusal, or "Choose a different video") still fires. No `capture`:
 * a phone then offers its camera and its library both.
 */
export const HiddenFileInput = forwardRef<HTMLInputElement, HiddenFileInputProps>(
  function HiddenFileInput({ accept, onFile, id, className = 'sr-only' }, ref) {
    return (
      <input
        ref={ref}
        id={id}
        type="file"
        accept={accept}
        className={className}
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}
      />
    );
  },
);
