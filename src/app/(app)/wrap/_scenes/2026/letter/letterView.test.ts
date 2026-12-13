import { goodness } from '../sceneTestKit';
import { letterFrame, letterView, psBody } from './letterView';

describe('letterView', () => {
  it('drops the server P.S. prefix, which the page draws bold', () => {
    expect(psBody('P.S. Goodness has set out to mentor.')).toBe('Goodness has set out to mentor.');
    expect(psBody(null)).toBeNull();
    expect(psBody('P.S.')).toBeNull();
  });
  it('reads the page from the letter', () => {
    const v = letterView(goodness());
    expect(v.dated).toBe('18 Dec 2026');
    expect(v.paragraphs[0]).toBe('To whom it may concern,');
    expect(v.thanks).toMatch(/^With thanks from \d+ mentees?$/);
  });
  it('fades the hint in, and out once sealed', () => {
    expect(letterFrame(1, false).hintOpacity).toBe(1);
    expect(letterFrame(1, true).hintOpacity).toBe(0);
    expect(letterFrame(0, false).cardY).toBe(20);
  });
});
