/**
 * Shared test harness for the two entry routes (`/sessions/{id}/enter` and
 * `/sessions/{id}/meet`, both on entryRoute): the backend's answers per step,
 * every call the route sent, the log lines, and one navigation helper. Call
 * setupEntryRouteHarness() once at the top of a node-environment test file.
 */
import { NextRequest, type NextResponse } from 'next/server';

type Step = 'move' | 'join' | 'door';
/** An answer, or what the network throws instead. */
export type Reply = { status: number; body?: unknown } | Error | DOMException;

/** What the backend answers, per step; set per test. */
export const replies: Partial<Record<Step, Reply>> = {};

/** Every call the route sent, in order: never anything else. */
export const seen: {
  step: Step;
  url: string;
  method: string;
  auth: string | null;
  /** The origin-lock header (backend #426). */
  secret: string | null;
  /** Preview as user's header: an entry route never sends it. */
  preview: string | null;
}[] = [];

const spyInfo = () => vi.spyOn(console, 'info').mockImplementation(() => {});
/** console.info, where each route logs its one line per request. */
export let info: ReturnType<typeof spyInfo>;
/** Every line logged, parsed. */
export const lines = () => info.mock.calls.map((args) => JSON.parse(String(args[0])));

function json(r: { status: number; body?: unknown }) {
  return new Response(r.body === undefined ? null : JSON.stringify(r.body), {
    status: r.status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function setupEntryRouteHarness() {
  beforeEach(() => {
    info = spyInfo();
    seen.length = 0;
    for (const k of Object.keys(replies) as Step[]) delete replies[k];
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', '');
    vi.stubEnv('BACKEND_URL', 'https://be.test');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: Request | string) => {
        const req = typeof input === 'string' ? new Request(input) : input;
        const step: Step = req.url.endsWith('/move-to-meet')
          ? 'move'
          : req.url.endsWith('/door')
            ? 'door'
            : 'join';
        seen.push({
          step,
          url: req.url,
          method: req.method,
          auth: req.headers.get('authorization'),
          secret: req.headers.get('x-edufurther-proxy-secret'),
          preview: req.headers.get('x-ef-preview'),
        });
        const r = replies[step];
        if (!r) throw new Error(`unexpected ${step}`);
        if (!('status' in r) || typeof r.status !== 'number') throw r;
        return json(r as { status: number; body?: unknown });
      }),
    );
  });
  afterEach(() => {
    info.mockRestore();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
}

type Route = (
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) => Promise<NextResponse>;

export type NavigateOptions = {
  /** Sec-Fetch-Site; null: an older browser that sends none. */
  site?: string | null;
  /** The token the proxy verified; null: signed out. */
  token?: string | null;
  extra?: Record<string, string>;
  query?: string;
};

/**
 * A navigation to `/sessions/{id}/{path}` through `GET`: the response, and
 * where it sends the browser (a path on this app, or the full outside URL).
 */
export async function navigate(
  GET: Route,
  path: 'enter' | 'meet',
  id = 'b1',
  { site = 'same-origin', token = 'tok', extra = {}, query = '' }: NavigateOptions = {},
) {
  const headers = new Headers(extra);
  if (site) headers.set('sec-fetch-site', site);
  if (token) headers.set('x-ef-access-token', token);
  const res = await GET(
    new NextRequest(`https://app.test/sessions/${id}/${path}${query}`, { headers }),
    { params: Promise.resolve({ id }) },
  );
  const loc = res.headers.get('location');
  const to = loc ? new URL(loc) : null;
  return { res, to: to && to.origin === 'https://app.test' ? to.pathname + to.search : loc };
}
