import { api } from './http';
import type { PendingBodies, PendingResponses } from './pending';

/**
 * **PENDING BACKEND**: one call the published spec doesn't have yet, through
 * the generated client (so the auth, preview and request-failed middleware
 * all apply) but typed by pending.ts instead of the spec. `op` is
 * "METHOD path" as pending.ts keys it; `{name}` in the path is filled from
 * `params.path`, as on the typed client. Once the spec ships the call, delete
 * its pending.ts entry and `tsc` points here: move it to `api.GET` etc.
 */
export type PendingOp = keyof PendingResponses & string;

type Method = 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE';

export type PendingInit<K extends PendingOp> = {
  params?: { path?: Record<string, string> };
  signal?: AbortSignal;
  /** Lets the request outlive the page (a leave report sent as the tab closes). */
  keepalive?: boolean;
} & (K extends keyof PendingBodies ? { body: PendingBodies[K] } : { body?: never });

export type PendingResult<K extends PendingOp> = {
  /** The success body; absent on an error. */
  data?: PendingResponses[K];
  /** The parsed problem body, when there is one. */
  error?: unknown;
  response: Response;
};

type Untyped = (
  path: string,
  init?: {
    params?: { path?: Record<string, string> };
    body?: unknown;
    signal?: AbortSignal;
    keepalive?: boolean;
  },
) => Promise<{ data?: unknown; error?: unknown; response: Response }>;

/** The generated client without its path types, for pending calls only. */
const untyped = api as unknown as Record<Method, Untyped>;

export async function pendingCall<K extends PendingOp>(
  op: K,
  init: PendingInit<K>,
): Promise<PendingResult<K>> {
  // A plain string here: with no pending call left, the op union is empty.
  const o: string = op;
  const space = o.indexOf(' ');
  const method = o.slice(0, space) as Method;
  const { data, error, response } = await untyped[method](o.slice(space + 1), init);
  // The pending.ts entry is the contract for this body until the spec types it.
  return { data: data as PendingResponses[K] | undefined, error, response };
}
