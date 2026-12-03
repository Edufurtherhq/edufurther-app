import { render } from '@testing-library/react';

const h = vi.hoisted(() => ({ props: [] as Record<string, unknown>[] }));
vi.mock('@mux/mux-player-react', () => ({
  default: (p: Record<string, unknown>) => {
    h.props.push(p);
    return <div data-testid="mux" />;
  },
}));

const { VideoPlayer } = await import('./VideoPlayer');

beforeEach(() => {
  h.props = [];
});

describe('VideoPlayer (Mux)', () => {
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
