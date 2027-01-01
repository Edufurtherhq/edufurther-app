// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const script = join(process.cwd(), 'scripts/check-boundaries.mjs');
let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'boundaries-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function run(files: Record<string, string>, cwd = dir) {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return spawnSync(process.execPath, [script, '--json'], { cwd, encoding: 'utf8' });
}

function check(files: Record<string, string>, cwd = dir) {
  const r = run(files, cwd);
  return (JSON.parse(r.stdout) as { violations: { rule: string; file: string; message: string }[] })
    .violations;
}

const pkg = JSON.stringify({
  checkBoundaries: {
    root: 'src',
    onDemand: { modules: ['sdk'], allow: ['sdk/small'], entries: ['page.tsx'] },
  },
});

describe('check-boundaries: on-demand modules stay out of the first load', () => {
  it('fails on a static import however deep, and shows the way in', () => {
    const found = check({
      'package.json': pkg,
      'src/app/x/page.tsx': `import './a.css';\nimport {\n  a, // the a\n} from '@/lib/a';`,
      'src/lib/a.ts': `export * from './b';`,
      'src/lib/b/index.ts': `import { big } from 'sdk';`,
    });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ rule: 'on-demand', file: 'src/lib/b/index.ts' });
    expect(found[0]!.message).toContain('src/app/x/page.tsx > src/lib/a.ts > src/lib/b/index.ts');
  });

  it('passes import(), types, allowed files, and code no entry reaches', () => {
    expect(
      check({
        'package.json': pkg,
        'src/app/page.tsx': `import { a } from '@/lib/a';`,
        'src/lib/a.ts': `import type { T } from 'sdk';\nimport { type U } from 'sdk';\nimport { s } from 'sdk/small/s';\nexport const load = () => import('./b');`,
        'src/lib/b.ts': `import { big } from 'sdk';`,
      }),
    ).toEqual([]);
  });

  const good = { modules: ['sdk'], entries: ['page.tsx'] };
  it.each([
    ['a mistyped key', { ...good, module: [] }, 'unknown key "onDemand.module"'],
    ['a name that isn’t in a list', { ...good, entries: 'page.tsx' }, 'must be an array'],
    ['not an object', ['sdk'], 'must be an object'],
    ['no modules', { entries: ['page.tsx'] }, '"onDemand.modules" must name'],
    ['an empty list of entries', { ...good, entries: [] }, '"onDemand.entries" must name'],
    ['an entry no file has', { ...good, entries: ['page.tsx', 'pgae.tsx'] }, 'names pgae.tsx'],
    ['a module nothing imports', { ...good, modules: ['sdk', 'skd'] }, 'names skd'],
  ])('refuses a config that would check less than it says: %s', (_, onDemand, says) => {
    const r = run({
      'package.json': JSON.stringify({ checkBoundaries: { root: 'src', onDemand } }),
      'src/app/page.tsx': `export const load = () => import('sdk');`,
    });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain(says);
  });

  it('this app: no page or layout reaches the Supabase SDK', () => {
    const app = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
      checkBoundaries: { onDemand: { modules: string[] } };
    };
    expect(app.checkBoundaries.onDemand.modules).toEqual(
      expect.arrayContaining(['@supabase/ssr', '@supabase/supabase-js']),
    );
    expect(check({}, process.cwd()).filter((v) => v.rule === 'on-demand')).toEqual([]);
  });
});
