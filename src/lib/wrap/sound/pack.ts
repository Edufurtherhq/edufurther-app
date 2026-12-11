import type { CueName } from './cueNames';

/**
 * One sound in a pack: the same audio in several formats, best first. The
 * loader tries the ones this browser says it can play first, then the rest,
 * until one decodes (Safari before 17 cannot decode WebM/Opus).
 */
export interface SoundSource {
  src: readonly string[];
  /** Linear gain applied on playback, 1 = as mastered. */
  gain?: number;
}

/** A swappable sound pack. A cue (or the music) with no entry uses the synth. */
export interface SoundPackManifest {
  id: string;
  /** The looping music bed. Replaces both synth styles when present. */
  music?: SoundSource;
  cues: Partial<Record<CueName, SoundSource>>;
}

export type PackKey = CueName | 'music';

/** Pack files live in public/wrap/sound/<pack>/ and are served from here. */
export const SOUND_PATH_PREFIX = '/wrap/sound/';

/**
 * Same-origin and under the sound folder, or null. The manifest is ours, but a
 * pack is a drop-in, so a stray absolute or protocol-relative URL is refused
 * rather than fetched from another origin.
 */
export function safeSoundUrl(raw: string, origin: string): string | null {
  try {
    const url = new URL(raw, origin);
    if (url.origin !== origin) return null;
    if (!url.pathname.startsWith(SOUND_PATH_PREFIX)) return null;
    return url.pathname + url.search;
  } catch {
    return null;
  }
}

const MIME_BY_EXT: Record<string, string> = {
  webm: 'audio/webm; codecs="opus"',
  opus: 'audio/ogg; codecs="opus"',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4; codecs="mp4a.40.2"',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
};

export type CanPlay = (mime: string) => boolean;

/** The browser's own answer; no answer means "try it anyway". */
export function browserCanPlay(): CanPlay {
  try {
    const el = document.createElement('audio');
    return (mime) => el.canPlayType(mime) !== '';
  } catch {
    return () => false;
  }
}

/** Sources this browser can play first, the rest after, order kept within each. */
export function orderSources(src: readonly string[], canPlay: CanPlay): string[] {
  const rated = src.map((url) => {
    const ext = (url.split('?')[0] ?? '').split('.').pop()?.toLowerCase() ?? '';
    const mime = MIME_BY_EXT[ext];
    return { url, ok: mime ? canPlay(mime) : false };
  });
  return [...rated.filter((r) => r.ok), ...rated.filter((r) => !r.ok)].map((r) => r.url);
}

export interface LoadedSound {
  buffer: AudioBuffer;
  gain: number;
}

/**
 * Fetches and decodes pack files once each, on demand, and caches the result.
 * A file that fails (404, bad decode, refused URL) resolves to null, so the
 * caller falls back to the synth without an error reaching the user.
 */
export class PackLoader {
  private readonly loaded = new Map<PackKey, LoadedSound | null>();
  private readonly pending = new Map<PackKey, Promise<LoadedSound | null>>();

  constructor(
    readonly manifest: SoundPackManifest,
    private readonly fetchImpl: typeof fetch = (...a) => fetch(...a),
    private readonly canPlay: CanPlay = browserCanPlay(),
  ) {}

  has(key: PackKey): boolean {
    return Boolean(this.source(key)?.src.length);
  }

  /** The decoded sound if it is ready; undefined while loading or absent. */
  get(key: PackKey): LoadedSound | undefined {
    return this.loaded.get(key) ?? undefined;
  }

  load(key: PackKey, ctx: BaseAudioContext): Promise<LoadedSound | null> {
    if (this.loaded.has(key)) return Promise.resolve(this.loaded.get(key) ?? null);
    const inFlight = this.pending.get(key);
    if (inFlight) return inFlight;
    const source = this.source(key);
    if (!source?.src.length) return Promise.resolve(null);
    const p = this.decodeFirst(source, ctx).then((sound) => {
      this.loaded.set(key, sound);
      this.pending.delete(key);
      return sound;
    });
    this.pending.set(key, p);
    return p;
  }

  /** Starts every file in the pack loading; cues are small and needed within seconds. */
  /**
   * The cues only. The music bed (tens of MB decoded) loads when music
   * starts, so reduced motion or sound left off never pays for it.
   */
  prefetch(ctx: BaseAudioContext): void {
    for (const key of Object.keys(this.manifest.cues) as CueName[]) void this.load(key, ctx);
  }

  private source(key: PackKey): SoundSource | undefined {
    return key === 'music' ? this.manifest.music : this.manifest.cues[key];
  }

  private async decodeFirst(
    source: SoundSource,
    ctx: BaseAudioContext,
  ): Promise<LoadedSound | null> {
    const origin = typeof location === 'undefined' ? '' : location.origin;
    for (const raw of orderSources(source.src, this.canPlay)) {
      const url = safeSoundUrl(raw, origin);
      if (!url) continue;
      try {
        const res = await this.fetchImpl(url);
        if (!res.ok) continue;
        const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
        return { buffer, gain: source.gain ?? 1 };
      } catch {
        // Next format, then the synth.
      }
    }
    return null;
  }
}
