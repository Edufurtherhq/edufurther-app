// @vitest-environment node
import {
  muxPlaybackId,
  muxVideoRole,
  sanitiseHtml,
  splitRelated,
  toArticleBody,
  toBodyBlocks,
  toPlainText,
} from './sanitize';

describe('sanitiseHtml: the allowlist', () => {
  it('keeps headings, paragraphs, lists, code, bold and italic', () => {
    const html =
      '<h2>A</h2><h3>B</h3><h4>C</h4><p>One<br>two</p><ul><li>x</li></ul><ol><li>y</li></ol>' +
      '<pre><code>z</code></pre><p><strong>s</strong> <em>e</em></p>';
    expect(sanitiseHtml(html)).toBe(html.replace('<br>', '<br />'));
  });

  it('maps h1 to h2, h5/h6 to h4, b to strong and i to em', () => {
    expect(sanitiseHtml('<h1>T</h1><h5>F</h5><h6>S</h6><b>b</b><i>i</i>')).toBe(
      '<h2>T</h2><h4>F</h4><h4>S</h4><strong>b</strong><em>i</em>',
    );
  });

  it('https links open in a new tab with rel=noopener noreferrer', () => {
    expect(sanitiseHtml('<a href="https://edufurther.org/x" target="_self">x</a>')).toBe(
      '<a href="https://edufurther.org/x" target="_blank" rel="noopener noreferrer">x</a>',
    );
  });

  it('mailto links and paths on this site stay in the tab', () => {
    expect(sanitiseHtml('<a href="mailto:support@edufurther.org">m</a>')).toBe(
      '<a href="mailto:support@edufurther.org">m</a>',
    );
    expect(sanitiseHtml('<a href="/settings">s</a>')).toBe('<a href="/settings">s</a>');
    expect(sanitiseHtml('<a href="#steps">s</a>')).toBe('<a href="#steps">s</a>');
  });

  it('a link to an article on our portal opens it in the Help centre', () => {
    const portal = 'https://edufurther.productlift.dev/p';
    expect(sanitiseHtml(`<a href="${portal}/report-a-chat-p73NUL">r</a>`)).toBe(
      '<a href="/help/articles/p73NUL">r</a>',
    );
    expect(sanitiseHtml(`<a href="${portal}/X4vAou/">g</a>`)).toBe(
      '<a href="/help/articles/X4vAou">g</a>',
    );
    expect(sanitiseHtml(`<a href="${portal}/missed-sessions-yaj2qO#steps">m</a>`)).toBe(
      '<a href="/help/articles/yaj2qO">m</a>',
    );
    // Another host, or a portal page that isn't a post, stays an outside link.
    expect(sanitiseHtml('<a href="https://evil.test/p/x-p73NUL">e</a>')).toContain(
      'href="https://evil.test/p/x-p73NUL"',
    );
    expect(sanitiseHtml('<a href="https://edufurther.productlift.dev/roadmap">r</a>')).toContain(
      'target="_blank"',
    );
  });

  it('a bare relative path is no link', () => {
    expect(sanitiseHtml('<a href="faq">f</a>')).toBe('f');
    expect(sanitiseHtml('<a href="/\\evil.test">e</a>')).toBe('e');
  });

  it('https images, lazy, with an alt', () => {
    expect(sanitiseHtml('<img src="https://cdn.test/a.png" onerror="x()">')).toBe(
      '<img src="https://cdn.test/a.png" loading="lazy" decoding="async" alt="" />',
    );
  });

  it('member-written HTML carries no images (a pixel would tell its author who looked)', () => {
    const html = '<p>a<img src="https://evil.test/p.png"></p><a href="https://x.test">x</a>';
    expect(sanitiseHtml(html, 'member')).toBe(
      '<p>a</p><a href="https://x.test" target="_blank" rel="noopener noreferrer">x</a>',
    );
    expect(toBodyBlocks(html, 'member')).toEqual([
      { kind: 'html', html: sanitiseHtml(html, 'member') },
    ]);
  });
});

describe('sanitiseHtml: XSS', () => {
  const cases: [string, string, string][] = [
    ['script with its text', '<p>a</p><script>alert(1)</script>', '<p>a</p>'],
    ['style with its text', '<style>body{display:none}</style><p>a</p>', '<p>a</p>'],
    ['iframe', '<iframe src="https://evil.test"></iframe><p>a</p>', '<p>a</p>'],
    ['object and embed', '<object data="x"></object><embed src="x"><p>a</p>', '<p>a</p>'],
    ['svg with onload', '<svg onload="alert(1)"><circle /></svg><p>a</p>', '<p>a</p>'],
    ['event attributes', '<p onclick="alert(1)" onmouseover="x">a</p>', '<p>a</p>'],
    ['style, class and id', '<p style="color:red" class="c" id="i">a</p>', '<p>a</p>'],
    [
      'a form and its inputs',
      '<form action="https://evil.test"><input name="p"></form><p>a</p>',
      '<p>a</p>',
    ],
    ['javascript: link', '<a href="javascript:alert(1)">x</a>', 'x'],
    ['encoded javascript: link', '<a href="jav&#x09;ascript:alert(1)">x</a>', 'x'],
    ['data: link', '<a href="data:text/html,<script>alert(1)</script>">x</a>', 'x'],
    ['http: link', '<a href="http://insecure.test">x</a>', 'x'],
    ['protocol-relative link', '<a href="//evil.test">x</a>', 'x'],
    ['link with no href', '<a name="x">x</a>', 'x'],
    ['javascript: image', '<img src="javascript:alert(1)"><p>a</p>', '<p>a</p>'],
    ['data: image', '<img src="data:image/png;base64,AAAA"><p>a</p>', '<p>a</p>'],
    ['http: image', '<img src="http://insecure.test/a.png"><p>a</p>', '<p>a</p>'],
    [
      'meta refresh',
      '<meta http-equiv="refresh" content="0;url=https://evil.test"><p>a</p>',
      '<p>a</p>',
    ],
    ['base tag', '<base href="https://evil.test/"><p>a</p>', '<p>a</p>'],
    ['comment', '<!-- <script>alert(1)</script> --><p>a</p>', '<p>a</p>'],
    ['broken markup', '<p>a<scr<script>ipt>alert(1)</script></p>', '<p>aipt&gt;alert(1)</p>'],
  ];
  it.each(cases)('%s', (_, input, out) => {
    expect(sanitiseHtml(input)).toBe(out);
  });

  it('nothing it returns can run script', () => {
    const all = cases.map(([, i]) => sanitiseHtml(i)).join('');
    expect(all).not.toMatch(/<script|javascript:|on\w+=|<iframe|<svg|data:/i);
  });
});

describe('role-marked videos (owner 2026-12-11)', () => {
  const html =
    '<p>Intro</p><p>https://stream.mux.com/MenteeClip0123456789?role=mentee</p>' +
    '<p>https://stream.mux.com/MentorClip0123456789?role=mentor</p><p>Steps</p>';

  it('reads the role from the link; anything else is no role', () => {
    expect(muxVideoRole('https://stream.mux.com/AbCdEfGhIj0123456789?role=mentor')).toBe('mentor');
    expect(muxVideoRole('https://stream.mux.com/AbCdEfGhIj0123456789?x=1&role=mentee')).toBe(
      'mentee',
    );
    expect(muxVideoRole('https://stream.mux.com/AbCdEfGhIj0123456789?role=admin')).toBeNull();
    expect(muxVideoRole('https://stream.mux.com/AbCdEfGhIj0123456789?role=mentors')).toBeNull();
    expect(muxVideoRole('https://stream.mux.com/AbCdEfGhIj0123456789')).toBeNull();
  });

  it('each viewer gets the clip for their role; with no viewer, both stay', () => {
    const ids = (role?: 'mentor' | 'mentee') =>
      toBodyBlocks(html, 'team', role).map((b) => (b.kind === 'video' ? b.playbackId : b.html));
    expect(ids('mentor')).toEqual(['<p>Intro</p>', 'MentorClip0123456789', '<p>Steps</p>']);
    expect(ids('mentee')).toEqual(['<p>Intro</p>', 'MenteeClip0123456789', '<p>Steps</p>']);
    expect(ids()).toEqual([
      '<p>Intro</p>',
      'MenteeClip0123456789',
      'MentorClip0123456789',
      '<p>Steps</p>',
    ]);
  });
});

describe('muxPlaybackId', () => {
  it('reads stream and player links', () => {
    expect(muxPlaybackId('https://stream.mux.com/AbCdEfGhIj0123456789.m3u8')).toBe(
      'AbCdEfGhIj0123456789',
    );
    expect(muxPlaybackId('https://player.mux.com/AbCdEfGhIj0123456789?autoplay=1')).toBe(
      'AbCdEfGhIj0123456789',
    );
  });

  it('nothing else', () => {
    for (const u of [
      'http://stream.mux.com/AbCdEfGhIj0123456789',
      'https://stream.mux.com.evil.test/AbCdEfGhIj0123456789',
      'https://evil.test/https://stream.mux.com/AbCdEfGhIj0123456789',
      'https://stream.mux.com/short',
      'https://stream.mux.com/AbCdEf-GhIj0123456789',
    ])
      expect(muxPlaybackId(u), u).toBeNull();
  });
});

describe('toBodyBlocks', () => {
  it('a Mux link alone on a line (bare or linked) becomes a video between html blocks', () => {
    const html =
      '<p>Before</p><p>https://stream.mux.com/AAAAAAAAAA1111111111</p><p>Middle</p>' +
      '<p><a href="https://player.mux.com/BBBBBBBBBB2222222222">Watch</a></p><p>After</p>';
    expect(toBodyBlocks(html)).toEqual([
      { kind: 'html', html: '<p>Before</p>' },
      { kind: 'video', playbackId: 'AAAAAAAAAA1111111111' },
      { kind: 'html', html: '<p>Middle</p>' },
      { kind: 'video', playbackId: 'BBBBBBBBBB2222222222' },
      { kind: 'html', html: '<p>After</p>' },
    ]);
  });

  it('a Mux link inside a sentence, or another link alone, stays a link', () => {
    const html =
      '<p>See https://stream.mux.com/AAAAAAAAAA1111111111 here</p><p><a href="https://edufurther.org">x</a></p>';
    expect(toBodyBlocks(html)).toEqual([{ kind: 'html', html: sanitiseHtml(html) }]);
  });

  it('a body that is only a video has no empty html block', () => {
    expect(toBodyBlocks('<p>https://stream.mux.com/AAAAAAAAAA1111111111</p>')).toEqual([
      { kind: 'video', playbackId: 'AAAAAAAAAA1111111111' },
    ]);
  });

  it('a Mux player embed becomes a video for its role; ProductLift’s own markup (2026-12-19)', () => {
    const frame = (src: string) =>
      `<iframe src="${src}" width="100%" height="360" allowfullscreen="true" title="Clip" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"></iframe>`;
    const html =
      '<p>Intro</p>' +
      frame('https://player.mux.com/MenteeClip0123456789?role=mentee') +
      `<p>${frame('https://player.mux.com/MentorClip0123456789?role=mentor')}</p>` +
      frame('https://player.mux.com/BothClip012345678901') +
      '<p>Steps</p>';
    const ids = (role?: 'mentor' | 'mentee') =>
      toBodyBlocks(html, 'team', role).map((b) => (b.kind === 'video' ? b.playbackId : b.html));
    expect(ids('mentee')).toEqual([
      '<p>Intro</p>',
      'MenteeClip0123456789',
      'BothClip012345678901',
      '<p>Steps</p>',
    ]);
    expect(ids('mentor')).toEqual([
      '<p>Intro</p>',
      'MentorClip0123456789',
      'BothClip012345678901',
      '<p>Steps</p>',
    ]);
    expect(toArticleBody(html, 'mentor').body.map((b) => b.kind)).toEqual([
      'html',
      'video',
      'video',
      'html',
    ]);
  });

  it('any other embed, or a Mux embed a member wrote, is dropped with its contents', () => {
    const others =
      '<p>A</p><iframe src="https://evil.test/https://player.mux.com/AAAAAAAAAA1111111111">x</iframe>' +
      '<iframe src="https://stream.mux.com.evil.test/AAAAAAAAAA1111111111"></iframe>' +
      '<iframe src="http://player.mux.com/AAAAAAAAAA1111111111"></iframe>' +
      '<iframe src="https://www.youtube.com/embed/abc"></iframe><p>B</p>';
    expect(toBodyBlocks(others)).toEqual([{ kind: 'html', html: '<p>A</p><p>B</p>' }]);
    const member = '<iframe src="https://player.mux.com/AAAAAAAAAA1111111111"></iframe><p>B</p>';
    expect(toBodyBlocks(member, 'member')).toEqual([{ kind: 'html', html: '<p>B</p>' }]);
  });

  it('an embed sharing a paragraph with text keeps that text in its own paragraph', () => {
    const html =
      '<p>Watch: <iframe src="https://player.mux.com/AAAAAAAAAA1111111111"></iframe></p>';
    expect(toBodyBlocks(html)).toEqual([
      { kind: 'html', html: '<p>Watch: </p>' },
      { kind: 'video', playbackId: 'AAAAAAAAAA1111111111' },
    ]);
    const after = '<p><iframe src="https://player.mux.com/AAAAAAAAAA1111111111"></iframe> Then</p>';
    expect(toBodyBlocks(after)).toEqual([
      { kind: 'video', playbackId: 'AAAAAAAAAA1111111111' },
      { kind: 'html', html: '<p> Then</p>' },
    ]);
  });

  it('an empty body is no blocks', () => {
    expect(toBodyBlocks('<script>x</script>')).toEqual([]);
  });
});

/** As the team writes it on ProductLift (The mentor promise, 2026-12-11). */
const portal = (slug: string, key: string, title: string) =>
  `<li><a href="https://edufurther.productlift.dev/p/${slug}-${key}">${title}</a></li>`;
const RELATED_LIST =
  '<h2>Related articles</h2><ul>' +
  portal('community-guidelines', 'X4vAou', 'Community guidelines') +
  portal('block-dates-or-take-a-break', 'iEO1Nr', 'Block dates or take a break') +
  portal('accept-or-decline-a-booking-request', 'Uw9nOM', 'Accept or decline a booking request') +
  '</ul>';

describe('toArticleBody: the article’s own Related list (one Related, not two)', () => {
  const BODY =
    '<p>Mentees count on the time you offer.</p><h2>I promise to</h2><ol><li>Follow the ' +
    '<a href="https://edufurther.productlift.dev/p/community-guidelines-X4vAou">Community ' +
    'guidelines</a>.</li></ol>';

  it('takes the trailing list out of the body and returns its keys in order', () => {
    const { body, relatedKeys } = toArticleBody(BODY + RELATED_LIST);
    expect(relatedKeys).toEqual(['X4vAou', 'iEO1Nr', 'Uw9nOM']);
    expect(body).toEqual([{ kind: 'html', html: sanitiseHtml(BODY) }]);
    // The in-body portal link still opens the article here.
    expect(sanitiseHtml(BODY)).toContain('<a href="/help/articles/X4vAou">');
  });

  it('matches the heading whatever its level, case, colon or bold', () => {
    for (const h of [
      '<h3>related articles</h3>',
      '<h1>Related Articles:</h1>',
      '<h2><strong>Related</strong></h2>',
      '<h4>Related&nbsp;articles</h4>',
    ]) {
      const html = `<p>x</p>${h}<ol>${portal('a', 'Abc123', 'A')}</ol>`;
      expect(toArticleBody(html).relatedKeys).toEqual(['Abc123']);
      expect(toArticleBody(html).body).toEqual([{ kind: 'html', html: '<p>x</p>' }]);
    }
  });

  it('a repeated key counts once', () => {
    const html = `<h2>Related articles</h2><ul>${portal('a', 'Abc123', 'A')}${portal('b', 'Abc123', 'A')}</ul>`;
    expect(toArticleBody(html)).toEqual({ body: [], relatedKeys: ['Abc123'] });
  });

  it.each([
    ['not the last heading', `${RELATED_LIST}<h2>Good to know</h2><p>x</p>`],
    ['text after the list', `${RELATED_LIST}<p>More soon.</p>`],
    ['another heading', RELATED_LIST.replace('Related articles', 'Good to know')],
    [
      'an outside link in the list',
      RELATED_LIST.replace(
        '</ul>',
        '<li><a href="https://edufurther.org/terms">Terms</a></li></ul>',
      ),
    ],
    [
      'an item with text beside the link',
      RELATED_LIST.replace('Community guidelines</a>', 'Community guidelines</a> first'),
    ],
    ['a heading with no list', '<p>x</p><h2>Related articles</h2>'],
  ])('leaves the body as written: %s', (_name, html) => {
    const { body, relatedKeys } = toArticleBody(html);
    expect(relatedKeys).toEqual([]);
    expect(body).toEqual(toBodyBlocks(html));
  });

  it('videos are still cut out of the rest, for the viewer’s role', () => {
    const html =
      '<p>https://stream.mux.com/AAAAAAAAAA1111111111?role=mentor</p>' +
      '<p>https://stream.mux.com/BBBBBBBBBB2222222222</p>' +
      RELATED_LIST;
    expect(toArticleBody(html, 'mentee')).toEqual({
      body: [{ kind: 'video', playbackId: 'BBBBBBBBBB2222222222' }],
      relatedKeys: ['X4vAou', 'iEO1Nr', 'Uw9nOM'],
    });
  });

  it('splitRelated works on sanitised HTML only (a raw portal link is not an article link)', () => {
    expect(splitRelated(RELATED_LIST).keys).toEqual([]);
  });

  it('toBodyBlocks keeps the list (requests and other bodies are untouched)', () => {
    expect(toBodyBlocks(RELATED_LIST)[0]).toMatchObject({
      html: expect.stringContaining('Related articles'),
    });
  });
});

describe('toPlainText', () => {
  it('drops every tag, keeps line breaks, decodes entities', () => {
    expect(
      toPlainText(
        '<p>We&#039;ve &amp; you</p><p>Line<br>two &lt;3 &#x1F600;</p><script>x</script>',
      ),
    ).toBe("We've & you\nLine\ntwo <3 \u{1F600}");
  });

  it('an entity that is not one stays as written', () => {
    expect(toPlainText('&madeup;')).toBe('&madeup;');
  });

  it('decoded text is still text: markup in it is never re-read as HTML by the caller', () => {
    expect(toPlainText('&lt;img src=x onerror=alert(1)&gt;')).toBe('<img src=x onerror=alert(1)>');
  });
});
