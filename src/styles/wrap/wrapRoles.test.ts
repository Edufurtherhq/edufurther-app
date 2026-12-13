import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * An element with a wrap type role (wrap.disp, .head, .ital, .mono) and its
 * own class must not override a role property from a one-class rule. Both
 * rules are (0,1,0), so stylesheet order decides, and a chunk that loads
 * wrap.module.css again (the Home banner) made the role win in the played
 * letter. Scope the override under a parent class instead: `.title .mail`.
 */
const ROLE_PROPS: Record<string, string[]> = {
  disp: ['font-family', 'font-weight', 'letter-spacing', 'line-height', 'font-variation-settings'],
  head: ['font-family', 'font-weight', 'letter-spacing', 'line-height', 'font-variation-settings'],
  ital: ['font-family', 'font-style', 'font-weight', 'letter-spacing'],
  mono: ['font-family', 'font-weight', 'text-transform', 'letter-spacing'],
};

function files(path: string, ext: string): string[] {
  if (statSync(path).isFile()) return path.endsWith(ext) ? [path] : [];
  return readdirSync(path).flatMap((f) => files(join(path, f), ext));
}

/** Properties set by rules whose selector is the bare `.name`. */
function oneClassProps(css: string, name: string): string[] {
  const out: string[] = [];
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = m[1]!.split(',').map((s) => s.trim());
    if (!selectors.includes(`.${name}`)) continue;
    for (const d of m[2]!.matchAll(/([\w-]+)\s*:/g)) out.push(d[1]!);
  }
  return out;
}

type Clash = { file: string; cls: string; role: string; props: string[] };

function clashes(tsx: string): Clash[] {
  const src = readFileSync(tsx, 'utf8');
  const imp = src.match(/import styles from '(\.\/[\w.]+\.module\.css)'/);
  if (!imp) return [];
  const css = readFileSync(join(dirname(tsx), imp[1]!), 'utf8');
  const found: Clash[] = [];
  for (const m of src.matchAll(/cx\(\s*wrap\.(disp|head|ital|mono)\s*,\s*styles\.(\w+)/g)) {
    const [, role, cls] = m as unknown as [string, string, string];
    const props = oneClassProps(css, cls).filter((p) => ROLE_PROPS[role]!.includes(p));
    if (props.length) found.push({ file: tsx, cls, role, props });
  }
  return found;
}

describe('wrap type roles', () => {
  it.each(files('src/app/(app)/wrap', '.tsx'))('%s scopes role overrides', (tsx) => {
    expect(clashes(tsx)).toEqual([]);
  });
});
