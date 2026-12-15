import { FakeAudioContext, fakeFetch, flush, installAudio } from './_test/fakeAudio';

type Engine = typeof import('./engine');
type Synth = typeof import('./synthCues');

/** A fresh module graph per test: the engine is a singleton, as in the app. */
async function load(): Promise<{ sound: Engine; synth: Synth }> {
  vi.resetModules();
  const sound = await import('./engine');
  const synth = await import('./synthCues');
  return { sound, synth };
}

function ctx(): FakeAudioContext {
  const c = FakeAudioContext.instances[0];
  if (!c) throw new Error('no AudioContext was created');
  return c;
}

beforeEach(() => {
  sessionStorage.clear();
  installAudio();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('wrap sound engine', () => {
  it('creates no AudioContext until a gesture unlocks it', async () => {
    const { sound } = await load();
    sound.play('softTap');
    sound.setMusic(true);
    sound.duck(true);
    expect(FakeAudioContext.instances).toHaveLength(0);
    expect(sound.isOn()).toBe(false);

    sound.firstTap();
    expect(FakeAudioContext.instances).toHaveLength(1);
    expect(sound.isOn()).toBe(true);
  });

  it('plays the synth for a cue the pack has no file for', async () => {
    const { sound, synth } = await load();
    const tap = vi.spyOn(synth.SYNTH_CUES, 'softTap');
    sound.firstTap();
    sound.play('softTap');
    expect(tap).toHaveBeenCalledTimes(1);
  });

  it('plays the file, not the synth, once the pack has one', async () => {
    vi.stubGlobal('fetch', fakeFetch(['/wrap/sound/test/tap.m4a']));
    const { sound, synth } = await load();
    const tap = vi.spyOn(synth.SYNTH_CUES, 'softTap');
    sound.loadPack({
      id: 'test',
      cues: { softTap: { src: ['/wrap/sound/test/tap.m4a'], gain: 0.5 } },
    });
    sound.firstTap();
    await flush();

    sound.play('softTap');
    expect(tap).not.toHaveBeenCalled();
    const played = ctx().sources.at(-1);
    expect(played?.buffer).toEqual({ decodedFrom: expect.any(ArrayBuffer) });
  });

  it('falls back to the synth when the file fails, and fetches nothing off-site', async () => {
    const fetch = fakeFetch([]);
    vi.stubGlobal('fetch', fetch);
    const { sound, synth } = await load();
    const tap = vi.spyOn(synth.SYNTH_CUES, 'softTap');
    sound.loadPack({
      id: 'test',
      cues: {
        softTap: {
          src: [
            'https://evil.example/tap.m4a',
            '//evil.example/x.webm',
            '/wrap/sound/test/missing.m4a',
          ],
        },
      },
    });
    sound.firstTap();
    await flush();

    sound.play('softTap');
    expect(tap).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls.map(([u]) => u)).toEqual(['/wrap/sound/test/missing.m4a']);
  });

  it('decodes a file once, however often it plays', async () => {
    vi.stubGlobal('fetch', fakeFetch(['/wrap/sound/test/tap.m4a']));
    const { sound } = await load();
    sound.loadPack({ id: 'test', cues: { softTap: { src: ['/wrap/sound/test/tap.m4a'] } } });
    sound.firstTap();
    await flush();
    sound.play('softTap');
    sound.play('softTap');
    expect(ctx().decodeAudioData).toHaveBeenCalledTimes(1);
  });

  it('remembers the speaker button for the session, and the next first tap obeys it', async () => {
    const { sound } = await load();
    sound.firstTap();
    expect(sessionStorage.getItem('efSound')).toBeNull();
    sound.toggle();
    expect(sound.isOn()).toBe(false);
    expect(sessionStorage.getItem('efSound')).toBe('off');

    const again = await load();
    again.sound.firstTap();
    expect(again.sound.isOn()).toBe(false);
  });

  it('notifies subscribers when sound turns on or off', async () => {
    const { sound } = await load();
    const listener = vi.fn();
    sound.subscribe(listener);
    sound.firstTap();
    sound.toggle();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('plays no music under reduced motion, but still plays cues', async () => {
    installAudio({ reduced: true });
    const { sound, synth } = await load();
    const tap = vi.spyOn(synth.SYNTH_CUES, 'softTap');
    sound.firstTap();
    sound.setMusic(true);
    expect(sound.musicKind()).toBeNull();
    sound.play('softTap');
    expect(tap).toHaveBeenCalled();
  });

  it('plays the synth groove when the pack has no music, the file loop when it has', async () => {
    const synthOnly = await load();
    synthOnly.sound.firstTap();
    synthOnly.sound.setMusic(true);
    expect(synthOnly.sound.musicKind()).toBe('synth');
    synthOnly.sound.release();

    installAudio();
    vi.stubGlobal('fetch', fakeFetch(['/wrap/sound/test/music.m4a']));
    const { sound } = await load();
    sound.loadPack({ id: 'test', music: { src: ['/wrap/sound/test/music.m4a'] }, cues: {} });
    sound.firstTap();
    sound.setMusic(true);
    await flush();
    expect(sound.musicKind()).toBe('file');
    expect(ctx().sources.some((s) => s.loop)).toBe(true);
  });

  it('suspends audio while the tab is hidden', async () => {
    const { sound } = await load();
    sound.firstTap();
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(ctx().suspend).toHaveBeenCalled();
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
  });

  it('the celebration cues build their voices without throwing, and only they feed the room', async () => {
    const { sound } = await load();
    sound.firstTap();
    const { getEngine } = await import('./context');
    const fx = getEngine()!.fx;
    const gains: Array<{ connect: ReturnType<typeof vi.fn> }> = [];
    const make = ctx().createGain;
    ctx().createGain = () => {
      const g = make();
      gains.push(g as never);
      return g;
    };
    const feedsRoom = () => gains.some((g) => g.connect.mock.calls.some(([to]) => to === fx));
    sound.play('stampThump');
    expect(feedsRoom()).toBe(false);
    for (const cue of ['trophyShimmer', 'fanfareHit', 'crowdCheer'] as const) {
      const before = ctx().oscillators + ctx().sources.length;
      expect(() => sound.play(cue)).not.toThrow();
      expect(ctx().oscillators + ctx().sources.length).toBeGreaterThan(before);
    }
    expect(feedsRoom()).toBe(true);
  });

  it('plays the afro bed by default; its sparse bar is guitar and shaker only', async () => {
    vi.useFakeTimers();
    const { sound } = await load();
    sound.firstTap();
    sound.setIntensity(0);
    sound.setMusic(true);
    const sparse = ctx().oscillators;
    // One sparse bar: 10 guitar plucks (the shaker is noise, not an oscillator).
    expect(sparse).toBe(10);
    sound.setIntensity(1);
    ctx().currentTime = 2.4;
    vi.advanceTimersByTime(200);
    // A full bar adds kick, bass and (on odd bars) the talking drum.
    expect(ctx().oscillators - sparse).toBeGreaterThan(10);
    vi.useRealTimers();
  });

  it('synthesizes every cue and every music style without a pack', async () => {
    vi.useFakeTimers();
    const { sound } = await load();
    const { CUE_NAMES } = await import('./cueNames');
    sound.firstTap();
    for (const cue of CUE_NAMES) sound.play(cue, { n: 2, dur: 0.2 });
    sound.setMusic(true);
    sound.setIntensity(0);
    sound.setStyle('groove');
    sound.setStyle('ambient');
    expect(sound.musicKind()).toBe('synth');
    ctx().currentTime = 4;
    vi.advanceTimersByTime(300);
    expect(ctx().oscillators).toBeGreaterThan(CUE_NAMES.length);
    sound.release();
    vi.advanceTimersByTime(3000);
    expect(ctx().suspend).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('release: the clock sleeps, the speaker reads off, and a hidden-tab round trip does not wake it', async () => {
    vi.useFakeTimers();
    const { sound } = await load();
    sound.firstTap();
    expect(sound.isOn()).toBe(true);
    sound.release();
    expect(sound.isOn()).toBe(false);
    vi.advanceTimersByTime(2600);
    expect(ctx().state).toBe('suspended');
    ctx().resume.mockClear();
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(ctx().resume).not.toHaveBeenCalled();
    // The next letter's first tap brings it back.
    sound.firstTap();
    expect(sound.isOn()).toBe(true);
    vi.useRealTimers();
  });

  it('after release the speaker reads off, and one press turns sound on (not "off" saved)', async () => {
    const { sound } = await load();
    sound.firstTap();
    sound.release();
    expect(sound.isOn()).toBe(false);
    sound.toggle();
    expect(sound.isOn()).toBe(true);
    expect(sessionStorage.getItem('efSound')).not.toBe('off');
  });

  it('a music file loop that stops fades on its own gain and is cut, so a restart never doubles it', async () => {
    vi.useFakeTimers();
    const { Music } = await import('./music');
    const c = new FakeAudioContext();
    const e = { ctx: c, musBus: c.createGain() };
    const m = new Music({ engine: () => e as never, file: () => Promise.resolve(null) });
    const stopSrc = vi.fn();
    const player = (
      m as unknown as {
        fromFile: (
          e: unknown,
          s: unknown,
        ) => { stop: () => void; fileGain: { gain: { linearRampToValueAtTime: unknown } } };
      }
    ).fromFile;
    c.createBufferSource = (() => ({
      connect: vi.fn(),
      start: vi.fn(),
      stop: stopSrc,
      loop: false,
      buffer: null,
    })) as never;
    const p = player.call(m, e, { buffer: {}, gain: 1 });
    p.stop();
    expect(p.fileGain.gain.linearRampToValueAtTime).toHaveBeenCalled();
    vi.advanceTimersByTime(2700);
    expect(stopSrc).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('a second release, or a letter reopened in time, leaves no sleep timer to fire later', async () => {
    vi.useFakeTimers();
    const { sound } = await load();
    sound.firstTap();
    sound.release();
    vi.advanceTimersByTime(1000);
    sound.release();
    sound.firstTap();
    sound.setMusic(true);
    vi.advanceTimersByTime(5000);
    expect(ctx().suspend).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('a music file that loads after a stop and restart never plays over the newer start', async () => {
    let finishA: (v: null) => void = () => {};
    const { Music } = await import('./music');
    const calls: Array<Promise<null>> = [
      new Promise<null>((r) => (finishA = r)),
      new Promise<null>(() => {}),
    ];
    const synth = vi.fn();
    const m = new Music({
      engine: (() => {
        const c = new FakeAudioContext();
        const e = { ctx: c, musBus: c.createGain() };
        return () => e as never;
      })(),
      file: () => calls.shift() ?? null,
    });
    // Its synth start, spied, stands for "a bed began playing".
    (m as unknown as { synth: () => unknown }).synth = () => {
      synth();
      return { kind: 'synth', stop: () => {} };
    };
    m.apply(true);
    m.apply(false);
    m.apply(true);
    finishA(null);
    await flush();
    expect(synth).not.toHaveBeenCalled();
  });

  it('a context down while sound is on comes back on the next tap (iOS)', async () => {
    const { sound } = await load();
    sound.firstTap();
    ctx().state = 'suspended';
    ctx().resume.mockClear();
    sound.play('softTap');
    expect(ctx().resume).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('pointerdown'));
    expect(ctx().resume).toHaveBeenCalledTimes(1);
  });
});
