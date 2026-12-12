import { keepWrapQuery, withWrapQuery, withoutWrapQuery, wrapEntry, wrapYear } from './wrapQuery';

const p = (s: string) => new URLSearchParams(s);

describe('wrap query', () => {
  it('reads the year, and nothing that is not one', () => {
    expect(wrapYear(p('wrap=2026'))).toBe(2026);
    expect(wrapYear(p('wrap=yes'))).toBeNull();
    expect(wrapYear(p(''))).toBeNull();
  });

  it('knows the email link from any other', () => {
    expect(wrapEntry(p('wrap=2026&from=email'))).toBe('email');
    expect(wrapEntry(p('wrap=2026'))).toBe('link');
  });

  it("knows Home's banner and slim bar; an unknown from is a link", () => {
    expect(wrapEntry(p('wrap=2026&from=banner'))).toBe('banner');
    expect(wrapEntry(p('wrap=2026&from=home_link'))).toBe('home_link');
    expect(wrapEntry(p('wrap=2026&from=tweet'))).toBe('link');
  });

  it('asks for the letter on the current URL, keeping the rest', () => {
    expect(withWrapQuery('/dashboard', p('tab=2'), 2026, 'banner')).toBe(
      '/dashboard?tab=2&wrap=2026&from=banner',
    );
    expect(withWrapQuery('/dashboard', p(''), 2026, 'home_link')).toBe(
      '/dashboard?wrap=2026&from=home_link',
    );
  });

  it('keeps the letter through a redirect between homes', () => {
    expect(keepWrapQuery('/dashboard', p('wrap=2026&from=email&x=1'))).toBe(
      '/dashboard?wrap=2026&from=email',
    );
    expect(keepWrapQuery('/dashboard', p('tab=1'))).toBe('/dashboard');
    expect(keepWrapQuery('/setup?step=2', p('wrap=2026'))).toBe('/setup?step=2&wrap=2026');
  });

  it('takes the letter off the URL on close and keeps the rest', () => {
    expect(withoutWrapQuery('/dashboard', p('wrap=2026&from=email&tab=2'))).toBe(
      '/dashboard?tab=2',
    );
    expect(withoutWrapQuery('/dashboard', p('wrap=2026'))).toBe('/dashboard');
  });
});
