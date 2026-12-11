import { render } from '@testing-library/react';

const h = vi.hoisted(() => ({ props: [] as Record<string, unknown>[], coveredFirst: false }));
vi.mock('@mux/mux-player-react', async () => {
  // mux-embed keeps a console of its own when it loads: ours must be in place by then.
  const { isRedacting } = await import('./redactConsole');
  h.coveredFirst = isRedacting();
  return {
    default: (p: Record<string, unknown>) => {
      h.props.push(p);
      return <div data-testid="mux" />;
    },
  };
});

const { VideoPlayer } = await import('./VideoPlayer');

beforeEach(() => {
  h.props = [];
});

describe('VideoPlayer (Mux)', () => {
  it('loading this module covers the console before the player code loads', () => {
    expect(h.coveredFirst).toBe(true);
  });

  it('plays the signed id with Mux Data and its cookies off, no poster, no autoplay', () => {
    const onError = vi.fn();
    render(<VideoPlayer playbackId="abc123" token="jwt" onError={onError} />);
    const p = h.props[0]!;
    expect(p).toMatchObject({
      playbackId: 'abc123',
      tokens: { playback: 'jwt' },
      streamType: 'on-demand',
      poster: '',
      disableTracking: true,
      disableCookies: true,
    });
    expect(p.autoPlay).toBeUndefined();
    (p.onError as () => void)();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('a public clip has no token, and starts only when asked (a press on our frame)', () => {
    const { rerender } = render(<VideoPlayer playbackId="pub1" onError={vi.fn()} />);
    expect(h.props[0]!.tokens).toBeUndefined();
    expect(h.props[0]!.autoPlay).toBeUndefined();
    rerender(<VideoPlayer playbackId="pub1" onError={vi.fn()} startPlaying />);
    expect(h.props.at(-1)!.autoPlay).toBe('any');
  });

  it('a mock id never reaches the host: a still frame, or a failure on cue', () => {
    const onError = vi.fn();
    const { container, rerender } = render(
      <VideoPlayer playbackId="mock-ty-1" token="t" onError={onError} />,
    );
    expect(h.props).toHaveLength(0);
    expect(container.querySelector('[data-mock-clip]')).toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
    rerender(<VideoPlayer playbackId="mock-fail" token="t" onError={onError} />);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(h.props).toHaveLength(0);
  });
});
