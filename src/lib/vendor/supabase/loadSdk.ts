import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * The one way to the Supabase client in the browser: everyone shares one load,
 * and so one client and the one place that refreshes the token.
 */

/** A retry after this long: a blip passes. */
const RETRY_MS = 600;

/**
 * The SDK's file, or Supabase behind it, couldn't be reached. That says nothing
 * about the session, so it must never read as signed out. A TypeError, as fetch rejects when the network
 * is unreachable: the data layer already calls that offline (normaliseError).
 */
export class AuthUnreachable extends TypeError {}

let loading: Promise<SupabaseClient> | null = null;
let loaded: SupabaseClient | null = null;
const waiting = new Set<(sb: SupabaseClient) => void>();

const fetchSdk = () => import('./sdk').then((m) => m.browserClient());

export function loadSdk(): Promise<SupabaseClient> {
  loading ??= fetchSdk()
    .catch(() => new Promise((r) => setTimeout(r, RETRY_MS)).then(fetchSdk))
    .then(
      (sb) => {
        loaded = sb;
        waiting.forEach((run) => run(sb));
        waiting.clear();
        return sb;
      },
      () => {
        // The next caller tries afresh.
        loading = null;
        throw new AuthUnreachable('The sign-in service could not be loaded');
      },
    );
  return loading;
}

/** The client if it is here already; never loads it. */
export const loadedSdk = () => loaded;

/** Runs once the client is here, whoever asked for it; never loads it. Returns the cancel. */
export function whenSdkLoads(run: (sb: SupabaseClient) => void): () => void {
  if (loaded) run(loaded);
  else waiting.add(run);
  return () => {
    waiting.delete(run);
  };
}
