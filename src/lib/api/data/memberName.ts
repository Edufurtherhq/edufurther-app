import 'server-only';
import createClient from 'openapi-fetch';
import type { paths } from '@/lib/api/generated/schema';
import { proxySecretHeaders } from '@/lib/backend';
import { mockOrigin, serverBackend } from './serverBackend';

/** A server call made while the member waits on a write: short. */
const NAME_TIMEOUT_MS = 3000;

/**
 * Server-only: the signed-in member's name as our backend has it ("Kemi
 * Okafor"), for a route that writes as them on another service (Feature
 * requests). From /me with their own token, never from the browser, so
 * nobody posts under a name they typed. Null when there is no backend, no
 * token, no name saved yet, or any failure.
 */
export async function fetchMemberName(accessToken: string | null): Promise<string | null> {
  const target = serverBackend(await mockOrigin());
  if (!target || (!accessToken && !target.mock)) return null;
  const api = createClient<paths>({ baseUrl: target.base });
  try {
    const { data } = await api.GET('/api/v1/me', {
      headers: {
        ...(target.mock ? {} : proxySecretHeaders()),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(NAME_TIMEOUT_MS),
    });
    const name = [data?.first_name, data?.last_name]
      .map((n) => n?.trim() ?? '')
      .filter(Boolean)
      .join(' ');
    return name || null;
  } catch {
    return null;
  }
}
