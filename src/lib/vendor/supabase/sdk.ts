import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { COOKIE_OPTIONS, SUPABASE_ANON_KEY, SUPABASE_URL } from './config';

/**
 * The only browser-side Supabase client (vendor seam: nothing else imports
 * @supabase/*). The session lives in cookies (@supabase/ssr), never in
 * localStorage, so src/proxy.ts can refresh it and the token never sits in JS
 * storage between visits. PKCE is the default flow.
 *
 * About 60 kB gzipped, so it is only ever reached through loadSdk's import().
 */
let client: SupabaseClient | null = null;

export function browserClient(): SupabaseClient {
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookieOptions: COOKIE_OPTIONS,
  });
  return client;
}
