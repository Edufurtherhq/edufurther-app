/**
 * The smallest AudioContext the sound layer runs against in jsdom (which has
 * no WebAudio). Records what was built so tests can tell a file playback from
 * a synth one.
 */
function param(value = 0) {
  return {
    value,
    cancelScheduledValues: vi.fn(),
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setValueCurveAtTime: vi.fn(),
  };
}

function node(extra: Record<string, unknown> = {}) {
  return { connect: vi.fn(), disconnect: vi.fn(), ...extra };
}

export class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state: 'running' | 'suspended' = 'running';
  sampleRate = 64;
  currentTime = 0;
  destination = node();
  sources: Array<{ buffer: unknown; loop: boolean }> = [];
  oscillators = 0;

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  resume = vi.fn(async () => {
    this.state = 'running';
  });
  suspend = vi.fn(async () => {
    this.state = 'suspended';
  });
  createGain = () => node({ gain: param(1) });
  createDynamicsCompressor = () => node({ threshold: param(), ratio: param() });
  createBiquadFilter = () => node({ type: 'lowpass', frequency: param(), Q: param() });
  createConvolver = () => node({ buffer: null });
  createWaveShaper = () => node({ curve: null });
  createOscillator = () => {
    this.oscillators++;
    return node({
      type: 'sine',
      frequency: param(),
      detune: param(),
      start: vi.fn(),
      stop: vi.fn(),
    });
  };
  createBuffer = (_channels: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  });
  createBufferSource = () => {
    const s = node({ buffer: null as unknown, loop: false, start: vi.fn(), stop: vi.fn() });
    this.sources.push(s as never);
    return s;
  };
  decodeAudioData = vi.fn(async (data: ArrayBuffer) => ({ decodedFrom: data }));
}

/** Installs the fake (and reduced motion as asked); returns the restore. */
export function installAudio({ reduced = false } = {}) {
  FakeAudioContext.instances = [];
  vi.stubGlobal('AudioContext', FakeAudioContext);
  window.matchMedia = vi.fn((q: string) => ({
    matches: q.includes('reduced-motion') ? reduced : false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as never;
}

/** A fetch that serves a fixed body for the listed paths and 404s the rest. */
export function fakeFetch(paths: readonly string[]) {
  return vi.fn(async (url: string) => {
    const ok = paths.includes(url);
    return { ok, arrayBuffer: async () => new ArrayBuffer(8) } as Response;
  });
}

export const flush = () => new Promise((r) => setTimeout(r, 0));
