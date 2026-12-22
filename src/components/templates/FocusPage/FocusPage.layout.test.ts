import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(__dirname, 'FocusPage.module.css'), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

/** Every `.call { … }` block's declarations, desktop then phone. */
const callBlocks = [...css.matchAll(/(?:^|\n)\s*\.call\s*\{([^}]*)\}/g)].map((m) => m[1]);

describe('the call page fits the window, above the consent card (QA D4, D5)', () => {
  it('desktop and phone: 100dvh less the band the consent card covers, so nothing scrolls', () => {
    expect(callBlocks).toHaveLength(2);
    for (const block of callBlocks) {
      // The body is padded by --ef-consent-h while the card shows (ConsentBanner):
      // the call takes the rest, so the card sits below Daily's controls.
      expect(block).toMatch(/height:\s*calc\(100dvh - var\(--ef-consent-h, 0px\)\)/);
      expect(block).not.toMatch(/(?:^|[^-])height:\s*100vh/);
    }
  });
});
