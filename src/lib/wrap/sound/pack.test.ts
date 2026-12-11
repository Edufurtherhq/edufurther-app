import { orderSources, safeSoundUrl } from './pack';

const ORIGIN = 'https://app.edufurther.com';

describe('safeSoundUrl', () => {
  it('keeps same-origin paths under the sound folder', () => {
    expect(safeSoundUrl('/wrap/sound/airmail/tap.webm', ORIGIN)).toBe(
      '/wrap/sound/airmail/tap.webm',
    );
    expect(safeSoundUrl(`${ORIGIN}/wrap/sound/a/b.m4a`, ORIGIN)).toBe('/wrap/sound/a/b.m4a');
  });

  it('refuses other origins and other folders', () => {
    expect(safeSoundUrl('https://cdn.example/wrap/sound/a.webm', ORIGIN)).toBeNull();
    expect(safeSoundUrl('//cdn.example/wrap/sound/a.webm', ORIGIN)).toBeNull();
    expect(safeSoundUrl('/api/me', ORIGIN)).toBeNull();
    expect(safeSoundUrl('/wrap/sound/../../api/me', ORIGIN)).toBeNull();
    expect(safeSoundUrl('data:audio/wav;base64,AAAA', ORIGIN)).toBeNull();
  });
});

describe('orderSources', () => {
  it('puts formats this browser can play first', () => {
    const safari = (mime: string) => mime.startsWith('audio/mp4');
    expect(orderSources(['/a.webm', '/a.m4a'], safari)).toEqual(['/a.m4a', '/a.webm']);
    expect(orderSources(['/a.webm', '/a.m4a'], () => true)).toEqual(['/a.webm', '/a.m4a']);
  });
});
