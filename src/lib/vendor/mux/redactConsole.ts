/**
 * The Mux player logs its signed playback token when a clip fails: in the
 * stream URL (`?token=…`) and in its "malformed token" warning, straight to
 * `console`, with no option to turn that off (mux-player 3.14.1, playback-core
 * 0.36.1). The token must never be logged (decision 372).
 *
 * Covered: console.log, info, warn, error and debug, from the moment
 * `installRedaction` loads (before the player code, so mux-embed's own copy of
 * the console is ours too), for strings, errors, plain data and the URL fields
 * of other objects. Not covered: other console methods (table, dir, trace),
 * anything that kept a console method before then, and the DevTools network
 * panel and DOM, which show the URL as the browser fetched it.
 * A JWT always opens with `eyJ` (base64 of `{"`), so nothing else is touched,
 * and an argument with no token in it is passed on as it was.
 */
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]*/g;
const REDACTED = '[redacted token]';
const METHODS = ['log', 'info', 'warn', 'error', 'debug'] as const;
/** Getters (not own fields) where a host object keeps the URL it loaded. */
const URL_GETTERS = ['url', 'responseURL', 'src', 'currentSrc'] as const;

export const redactText = (s: string) => s.replace(JWT, REDACTED);

/** An own field or URL getter that may throw (a host object's), read safely. */
function read(obj: object, key: string): unknown {
  try {
    return (obj as Record<string, unknown>)[key];
  } catch {
    return undefined;
  }
}

/** The error itself, or a copy of the same class with the token out of its text and fields. */
function redactError(e: Error, depth: number): Error {
  const message = redactText(e.message);
  const stack = e.stack === undefined ? undefined : redactText(e.stack);
  const fields = Object.keys(e).map((k) => [k, read(e, k), redact(read(e, k), depth + 1)]);
  if (message === e.message && stack === e.stack && fields.every(([, a, b]) => a === b)) return e;
  const copy = Object.setPrototypeOf(new Error(message), Object.getPrototypeOf(e)) as Error;
  copy.name = e.name;
  if (stack !== undefined) copy.stack = stack;
  if ('cause' in e) copy.cause = e.cause;
  for (const [k, , v] of fields) (copy as unknown as Record<string, unknown>)[k as string] = v;
  return copy;
}

/**
 * Another kind of object (an XHR, a fragment, an element): itself, or, when a
 * string field or URL holds a token, a shallow plain copy without it.
 */
function redactHost(obj: object): unknown {
  const keys = new Set<string>([...Object.keys(obj), ...URL_GETTERS]);
  const strings = [...keys].flatMap((k) => {
    const v = read(obj, k);
    return typeof v === 'string' ? [[k, v] as const] : [];
  });
  if (!strings.some(([, v]) => redactText(v) !== v)) return obj;
  const copy: Record<string, unknown> = { kind: obj.constructor?.name ?? 'Object' };
  // Shallow: its plain values, never the objects it holds (they may hold the URL too).
  for (const k of Object.keys(obj)) {
    const v = read(obj, k);
    // Read again, not reused: a getter above can fill a field in (a URL cache).
    if (typeof v === 'string') copy[k] = redactText(v);
    else if (v === null || (typeof v !== 'object' && typeof v !== 'function')) copy[k] = v;
  }
  for (const [k, v] of strings) copy[k] = redactText(v);
  return copy;
}

/** The value with any token out: the same value when there was none. */
export function redact(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return redactText(value);
  if (depth > 3 || value === null || typeof value !== 'object') return value;
  if (value instanceof Error) return redactError(value, depth);
  if (Array.isArray(value)) {
    const out = value.map((v) => redact(v, depth + 1));
    return out.every((v, i) => v === value[i]) ? value : out;
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return redactHost(value);
  const entries = Object.entries(value as Record<string, unknown>);
  const out = entries.map(([k, v]) => [k, redact(v, depth + 1)] as const);
  return out.every(([, v], i) => v === entries[i]![1]) ? value : Object.fromEntries(out);
}

const installed = new WeakSet<object>();

/** Whether this console's methods already pass through `redact`. */
export const isRedacting = (target: Console = console) => installed.has(target);

/** Once per console: each covered method passes its arguments through `redact`. */
export function redactConsoleTokens(target: Console = console): void {
  if (installed.has(target)) return;
  installed.add(target);
  for (const m of METHODS) {
    const original = target[m].bind(target);
    target[m] = (...args: unknown[]) => original(...args.map((a) => redact(a)));
  }
}
