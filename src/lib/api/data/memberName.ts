import 'server-only';
import { mockOrigin, serverClient } from './serverBackend';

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
  const client = serverClient(await mockOrigin(), {
    token: accessToken,
    timeoutMs: NAME_TIMEOUT_MS,
  });
  if (!client || (!accessToken && !client.mock)) return null;
  try {
    const { data } = await client.api.GET('/api/v1/me', {
      headers: client.headers(),
      cache: 'no-store',
      signal: client.signal(),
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
