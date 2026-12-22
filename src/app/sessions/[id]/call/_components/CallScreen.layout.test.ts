import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NARROW_QUERY } from '@/lib/utils/narrow';

const css = readFileSync(join(__dirname, 'CallScreen.module.css'), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

/** Every `.moveCard { … }` block's declarations, desktop then phone. */
const cardBlocks = [...css.matchAll(/(?:^|\n)\s*\.moveCard\s*\{([^}]*)\}/g)].map((m) => m[1]);

describe('the Move to Google Meet card sits at the bottom centre (owner, 22 Dec, joinfix3 B)', () => {
  it('desktop: centred over the call, 12px above Daily’s 58px control bar', () => {
    expect(cardBlocks).toHaveLength(2);
    const [desk] = cardBlocks;
    expect(desk).toMatch(/--call-daily-bar-h:\s*58px/);
    expect(desk).toMatch(/bottom:\s*calc\(var\(--call-daily-bar-h\) \+ var\(--space-3\)\)/);
    expect(desk).toMatch(/left:\s*50%/);
    expect(desk).toMatch(/transform:\s*translateX\(-50%\)/);
    // Not capped at half the call by left: 50% (a tablet with the panel open).
    expect(desk).toMatch(/width:\s*max-content/);
    expect(desk).toMatch(/max-width:\s*min\(360px, calc\(100% - 2 \* var\(--space-3\)\)\)/);
    // Never back at the top, over the call's own corner.
    expect(desk).not.toMatch(/(?:^|[^-])top:/);
  });

  it('phone: the call’s width less 12px each side, still above the bar', () => {
    // The phone block sits in the media query useIsNarrow answers.
    const query = NARROW_QUERY.replace(/[()]/g, '\\$&');
    expect(css).toMatch(new RegExp(`@media ${query}[\\s\\S]*\\.moveCard\\s*\\{`));
    const [, phone] = cardBlocks;
    expect(phone).toMatch(/left:\s*var\(--space-3\)/);
    expect(phone).toMatch(/right:\s*var\(--space-3\)/);
    expect(phone).toMatch(/transform:\s*none/);
    expect(phone).toMatch(/(?:^|[^-])width:\s*auto/);
    expect(phone).not.toMatch(/bottom:/);
  });
});
