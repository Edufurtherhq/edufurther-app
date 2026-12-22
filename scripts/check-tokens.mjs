#!/usr/bin/env node
/**
 * check-tokens.mjs — one colour, one token (DRY, CLAUDE.md 14; owner 2026-12-22).
 *
 * Every hex colour is written once across src/styles/tokens/*.css. A second
 * token that needs the same colour points at the first with var(--…), so a
 * design change reaches both and nobody adds a near-copy of a token that
 * already exists (the 22 Dec yellow tokens). Map a design file's hex fallback
 * onto the existing token instead of adding a new one.
 *
 * Exit 0 clean, 1 duplicates found, 2 misconfigured (no token files scanned).
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(process.cwd(), 'src', 'styles', 'tokens');
if (!existsSync(DIR)) {
  process.stderr.write('check-tokens: src/styles/tokens not found\n');
  process.exit(2);
}
const files = readdirSync(DIR).filter((f) => f.endsWith('.css'));
if (files.length === 0) {
  process.stderr.write('check-tokens: no token files scanned\n');
  process.exit(2);
}

const DECL = /^\s*(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/gm;
const byValue = new Map();
for (const f of files) {
  const src = readFileSync(join(DIR, f), 'utf8');
  for (const m of src.matchAll(DECL)) {
    const line = src.slice(0, m.index).split('\n').length;
    const hex = m[2].toLowerCase();
    if (!byValue.has(hex)) byValue.set(hex, []);
    byValue.get(hex).push(`${f}:${line} ${m[1]}`);
  }
}

const dups = [...byValue].filter(([, at]) => at.length > 1);
if (dups.length === 0) {
  process.stdout.write(`check-tokens: clean (${byValue.size} colours in ${files.length} files)\n`);
  process.exit(0);
}
for (const [hex, at] of dups) {
  process.stdout.write(`${hex} is defined ${at.length} times: ${at.join(', ')}\n`);
}
process.stdout.write('Keep the first; point the others at it with var(--…).\n');
process.exit(1);
