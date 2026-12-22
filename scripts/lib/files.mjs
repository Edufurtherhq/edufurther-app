/**
 * Helpers the check scripts share: walking a source tree and reading a
 * script's settings from package.json. Each check keeps its own rules; only
 * the plumbing lives here.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Every file under `dir`, depth first, in directory order.
 * - `skipDir(name)`: true prunes that directory.
 * - `keep(path, name)`: false leaves that file out.
 * - `tolerant`: an unreadable directory counts as empty instead of throwing.
 */
export function listFiles(
  dir,
  { skipDir = () => false, keep = () => true, tolerant = false } = {},
) {
  const out = [];
  (function walk(d) {
    let entries;
    try {
      entries = readdirSync(d, { withFileTypes: true });
    } catch (err) {
      if (tolerant) return;
      throw err;
    }
    for (const entry of entries) {
      const full = join(d, entry.name);
      // Follow a symlink to what it points at, as the scans' old statSync did; a broken one is skipped.
      const kind = entry.isSymbolicLink() ? statOrNull(full) : entry;
      if (!kind) continue;
      if (kind.isDirectory()) {
        if (!skipDir(entry.name)) walk(full);
      } else if (kind.isFile() && keep(full, entry.name)) {
        out.push(full);
      }
    }
  })(dir);
  return out;
}

/** statSync, or null for a link whose target is gone. */
function statOrNull(path) {
  try {
    return statSync(path);
  } catch {
    return null;
  }
}

/**
 * The `key` block of package.json in `cwd` ({} when there is no package.json
 * or no such key). Throws when package.json is not valid JSON, with the
 * message each script has always printed.
 */
export function packageConfig(key, cwd = process.cwd()) {
  const pkgPath = join(cwd, 'package.json');
  if (!existsSync(pkgPath)) return {};
  try {
    return JSON.parse(readFileSync(pkgPath, 'utf8'))[key] ?? {};
  } catch (err) {
    throw new Error(`package.json is not valid JSON: ${err.message}`);
  }
}
