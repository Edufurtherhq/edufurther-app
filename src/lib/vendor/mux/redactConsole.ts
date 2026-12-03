/**
 * The Mux player logs its signed playback token when a clip fails: in the
 * stream URL (`?token=…`) and in its "malformed token" warning, straight to
 * `console`, with no option to turn that off (mux-player 3.14.1, playback-core
 * 0.36.1). The token must never be logged (decision 372), so while the player
 * code is loaded every console line has any JWT in it replaced. A JWT always
 * opens with `eyJ` (base64 of `{"`), so nothing else is touched.
 */
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]*/g;
const REDACTED = '[redacted token]';
const METHODS = ['log', 'info', 'warn', 'error', 'debug'] as const;

export const redactText = (s: string) => s.replace(JWT, REDACTED);

/** Strings, errors and plain objects (the player's error data) copied with the token out. */
export function redact(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return redactText(value);
  if (depth > 3 || value === null || typeof value !== 'object') return value;
  if (value instanceof Error) {
    const e = new Error(redactText(value.message));
    e.name = value.name;
    if (value.stack) e.stack = redactText(value.stack);
    return e;
  }
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, redact(v, depth + 1)]),
  );
}

const installed = new WeakSet<object>();

/** Once per console: every method passes its arguments through `redact`. */
export function redactConsoleTokens(target: Console = console): void {
  if (installed.has(target)) return;
  installed.add(target);
  for (const m of METHODS) {
    const original = target[m].bind(target);
    target[m] = (...args: unknown[]) => original(...args.map((a) => redact(a)));
  }
}
