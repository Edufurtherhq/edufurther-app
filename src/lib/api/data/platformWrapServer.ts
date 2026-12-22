import { PREVIEW_LOOKUP_TIMEOUT_MS, serverClient } from './serverBackend';

/** The few figures the link preview draws: counts only, never a name. */
export type PlatformPreviewFigures = { mentees: number; mentors: number; minutes: number };

/**
 * What the public read says, for the link preview: its figures, `off` (the
 * switch is off: the server's 404, as the page shows), or `failed` (no
 * backend, a timeout, any other answer: the preview draws its fallback).
 */
export type PlatformPreviewRead =
  { kind: 'ok'; figures: PlatformPreviewFigures } | { kind: 'off' } | { kind: 'failed' };

/**
 * Server-only: the public Platform wrap for `year`, the same GET
 * /wraps/public/{year} the page makes (no token), reduced to three counts at
 * once, so nothing else in the payload can reach the image.
 */
export async function readPlatformPreviewOnServer(
  year: number,
  origin: string,
): Promise<PlatformPreviewRead> {
  const client = serverClient(origin, { timeoutMs: PREVIEW_LOOKUP_TIMEOUT_MS });
  if (!client) return { kind: 'failed' };
  try {
    const { data, response } = await client.api.GET('/api/v1/wraps/public/{year}', {
      params: { path: { year } },
      headers: client.headers(),
      signal: client.signal(),
    });
    if (response.status === 404) return { kind: 'off' };
    if (!data) return { kind: 'failed' };
    const f = data.figures;
    return { kind: 'ok', figures: { mentees: f.mentees, mentors: f.mentors, minutes: f.minutes } };
  } catch {
    return { kind: 'failed' };
  }
}
