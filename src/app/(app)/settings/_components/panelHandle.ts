/** What the screen needs to guard a tab switch. */
export type PanelHandle = {
  dirty: () => boolean;
  /** Saves; false when it couldn't (gaps shown, or the write failed). */
  save: () => Promise<boolean>;
  discard: () => void;
};
