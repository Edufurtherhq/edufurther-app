import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Every --wrap-* custom property a wrap stylesheet reads is defined in
 * tokens/wrap.css or the wrap module. A merge once dropped the type sizes and
 * every var(--wrap-text-*) silently fell back to the inherited 14px.
 */
const ROOTS = ['src/app/(app)/wrap', 'src/styles/wrap', 'src/styles/tokens/wrap.css'];

function cssFiles(path: string): string[] {
  if (statSync(path).isFile()) return path.endsWith('.css') ? [path] : [];
  return readdirSync(path).flatMap((f) => cssFiles(join(path, f)));
}

const files = ROOTS.flatMap(cssFiles);
const all = files.map((f) => readFileSync(f, 'utf8')).join('\n');
const defined = new Set([...all.matchAll(/(--wrap-[\w-]+)\s*:/g)].map((m) => m[1]));

describe('wrap tokens', () => {
  it.each(files)('%s reads only defined --wrap-* tokens', (file) => {
    // A read with a fallback, var(--x, …), is a per-element knob set inline.
    const used = [...readFileSync(file, 'utf8').matchAll(/var\((--wrap-[\w-]+)\s*\)/g)].map(
      (m) => m[1],
    );
    expect(used.filter((t) => !defined.has(t))).toEqual([]);
  });
});
