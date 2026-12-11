// @vitest-environment node
import { memberText, textToHtml } from './sanitize';

describe('memberText: what a member types, made safe to store', () => {
  it('drops controls, zero-width and bidi characters, collapses spaces and blank lines', () => {
    expect(memberText('  a\u0000b​ c‮ d \r\n\r\n\r\n\r\ne  ', 100)).toBe('ab c d\n\ne');
  });

  it('one line for a title; cut to max characters, not bytes', () => {
    expect(memberText('Dark\n  mode', 100, true)).toBe('Dark mode');
    expect(memberText('ééééé', 3)).toBe('ééé');
  });

  it('anything but a string is empty', () => {
    expect(memberText(42, 10)).toBe('');
    expect(memberText(null, 10)).toBe('');
  });
});

describe('textToHtml: plain text as wysiwyg HTML', () => {
  it('escapes every special character; blank lines are paragraphs, newlines breaks', () => {
    expect(textToHtml('<script>"x" & \'y\'</script>\nnext\n\nlast')).toBe(
      '<p>&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;<br>next</p><p>last</p>',
    );
  });
});
