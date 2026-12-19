import 'server-only';
import sanitizeHtml from 'sanitize-html';
import type { HelpBodyBlock, HelpRole } from '@/types/help';

/**
 * ProductLift bodies are wysiwyg HTML written on another site: everything is
 * sanitised here, on the server, against an allowlist, before a page renders
 * it. sanitize-html (htmlparser2, no DOM) runs on the server only, so it adds
 * nothing to any browser bundle.
 *
 * Kept: headings, paragraphs, line breaks, lists, links (https, mailto, a
 * path on this site, or an anchor), https images, code, bold and italic. Everything else is
 * dropped: scripts, styles, iframes, forms and their contents, every class,
 * style, id and event attribute, and any other scheme (javascript:, data:,
 * http:, protocol-relative //). The one exception: a Mux player embed in a
 * team article becomes our own video block (see muxEmbedsToLinks), never an iframe.
 */
/** A post on our portal: `/p/{slug}-{key}`, the key being the last six characters. */
const PORTAL_POST =
  /^https:\/\/edufurther\.productlift\.dev\/p\/(?:[A-Za-z0-9-]*-)?([A-Za-z0-9]{6})\/?(?:[?#].*)?$/;

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'h2',
    'h3',
    'h4',
    'p',
    'br',
    'ul',
    'ol',
    'li',
    'a',
    'img',
    'code',
    'pre',
    'strong',
    'em',
  ],
  allowedAttributes: {
    a: ['href', 'rel', 'target'],
    img: ['src', 'alt', 'width', 'height', 'loading', 'decoding'],
  },
  allowedSchemes: [],
  allowedSchemesByTag: { a: ['https', 'mailto'], img: ['https'] },
  allowedSchemesAppliedToAttributes: ['href', 'src'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  // Their text goes too, not only the tags.
  nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript', 'iframe', 'object', 'embed'],
  transformTags: {
    // One page title (the article's own h1): its headings start at h2.
    h1: 'h2',
    h5: 'h4',
    h6: 'h4',
    b: 'strong',
    i: 'em',
    a: (tagName, attribs): sanitizeHtml.Tag => {
      const href = attribs.href?.trim() ?? '';
      // A path on this site, an anchor on the page or an email stays in the tab;
      // an https link opens a new one, without giving that page a handle on ours.
      if (/^(\/(?![/\\])|#|mailto:)/i.test(href)) return { tagName, attribs: { href } };
      // A link to another article on the portal opens that article here, so one
      // link works on both: ProductLift's own page and our Help centre.
      const key = PORTAL_POST.exec(href)?.[1];
      if (key) return { tagName, attribs: { href: `/help/articles/${key}` } };
      if (/^https:/i.test(href))
        return { tagName, attribs: { href, target: '_blank', rel: 'noopener noreferrer' } };
      // Anything else (none, a bare relative path, another scheme) is no link.
      return { tagName, attribs: {} };
    },
    img: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, loading: 'lazy', decoding: 'async', alt: attribs.alt ?? '' },
    }),
  },
  // An image whose src was dropped would be an empty box.
  exclusiveFilter: (frame) => frame.tag === 'img' && !frame.attribs.src,
};

/** A link whose href was dropped would be a dead control: keep its text, lose the link. */
function unwrapDeadLinks(html: string): string {
  return html.replace(/<a(?:\s+(?:target|rel)="[^"]*")*>([\s\S]*?)<\/a>/g, '$1');
}

/**
 * Who wrote it. `team`: help articles and the changelog. `member`: a feature
 * request a member posted, so no images: an image on another host would tell
 * its author who opened the request (IP, browser).
 */
export type Author = 'team' | 'member';

const MEMBER_OPTIONS: sanitizeHtml.IOptions = {
  ...OPTIONS,
  allowedTags: (OPTIONS.allowedTags as string[]).filter((t) => t !== 'img'),
};

/** Sanitised HTML, as one string. */
export function sanitiseHtml(html: string, author: Author = 'team'): string {
  return unwrapDeadLinks(sanitizeHtml(html, author === 'member' ? MEMBER_OPTIONS : OPTIONS)).trim();
}

/**
 * A Mux playback URL: stream.mux.com/{id}(.m3u8) or player.mux.com/{id}. A
 * playback id is letters and digits only.
 */
const MUX =
  /^https:\/\/(?:stream|player)\.mux\.com\/([A-Za-z0-9]{10,64})(?:\.m3u8)?(?:[?#][^\s"<]*)?$/;

export function muxPlaybackId(url: string): string | null {
  return MUX.exec(url.trim())?.[1] ?? null;
}

/**
 * Who a video is for, from `?role=mentor` or `?role=mentee` on its link: an
 * article for both roles carries one clip filmed from each side, and each
 * viewer sees their own (owner 2026-12-11). No role: everyone sees it.
 */
export function muxVideoRole(url: string): HelpRole | null {
  const role = /[?&]role=(mentor|mentee)(?:[&#]|$)/.exec(url.trim())?.[1];
  return role === 'mentor' || role === 'mentee' ? role : null;
}

/**
 * A Mux player embed, as ProductLift keeps it (iframe, optionally in its own
 * paragraph). ProductLift plays the embed on its own page; here it becomes a
 * line holding only the player link, rebuilt from the playback id and role
 * alone, so it turns into the same video block (owner 2026-12-19). Any other
 * iframe is left for the sanitiser to drop.
 */
const IFRAME = /(<p>\s*)?<iframe\b[^>]*?\ssrc="([^"]*)"[^>]*>[\s\S]*?<\/iframe>(\s*<\/p>)?/gi;

function muxEmbedsToLinks(html: string): string {
  return html.replace(IFRAME, (whole, open?: string, src = '', close?: string) => {
    const url = decodeAttr(src);
    const id = /^https:\/\/player\.mux\.com\//i.test(url) ? muxPlaybackId(url) : null;
    if (!id) return whole;
    const role = muxVideoRole(url);
    const line = `<p>https://player.mux.com/${id}${role ? `?role=${role}` : ''}</p>`;
    // An embed that opens or ends a paragraph of text: the text keeps its own paragraph.
    if (open && !close) return `${line}<p>`;
    if (close && !open) return `</p>${line}`;
    return line;
  });
}

/** A paragraph holding only a link (as a link, or as bare text). */
const LONE_LINK_P = /<p>\s*(?:<a href="([^"]+)"[^>]*>[\s\S]*?<\/a>|(https:\/\/[^\s<"]+))\s*<\/p>/g;

const decodeAttr = (s: string) => s.replace(/&amp;/g, '&');

/**
 * An article body: sanitised HTML, cut at every Mux link that sits on a line
 * of its own, which becomes a video block the page's player renders. Given a
 * viewer's role, a video marked for the other role is left out.
 */
export function toBodyBlocks(
  html: string,
  author: Author = 'team',
  viewer?: HelpRole,
): HelpBodyBlock[] {
  const source = author === 'team' ? muxEmbedsToLinks(html) : html;
  return cutBlocks(sanitiseHtml(source, author), viewer);
}

/** An article's own link, as the `a` transform writes a portal article link. */
const ARTICLE_LINK = /^<a href="\/help\/articles\/([A-Za-z0-9]{6})">[\s\S]*<\/a>$/;

/**
 * The article's own "Related articles" list: its last heading, if that heading
 * says Related, followed by one list that ends the body, every item a link to
 * another article. Returns the body without it and the linked keys, in order.
 * Anything else (another heading, an outside link, text after the list) is
 * left in the body as written.
 */
export function splitRelated(clean: string): { html: string; keys: string[] } {
  const none = { html: clean, keys: [] };
  const heading = [...clean.matchAll(/<(h[234])>([\s\S]*?)<\/\1>/g)].at(-1);
  if (!heading || heading.index === undefined) return none;
  const label = toPlainText(heading[2]!)
    .replace(/\s+/g, ' ')
    .replace(/[\s:]+$/, '')
    .trim()
    .toLowerCase();
  if (label !== 'related articles' && label !== 'related') return none;
  const rest = clean.slice(heading.index + heading[0].length);
  const list = /^\s*<(ul|ol)>((?:(?!<\/?(?:ul|ol)>)[\s\S])*)<\/\1>\s*$/.exec(rest);
  if (!list) return none;
  const items = [...list[2]!.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]!.trim());
  if (items.length === 0 || list[2]!.replace(/<li>[\s\S]*?<\/li>/g, '').trim() !== '') return none;
  const keys: string[] = [];
  for (const item of items) {
    // One link per item, and nothing but the link.
    const key = item.split('<a ').length === 2 ? ARTICLE_LINK.exec(item)?.[1] : undefined;
    if (!key) return none;
    if (!keys.includes(key)) keys.push(key);
  }
  return { html: clean.slice(0, heading.index).trim(), keys };
}

/**
 * A Help article's body, its hand-picked Related list taken out: the page
 * draws those as its own Related section (one Related, not two).
 */
export function toArticleBody(
  html: string,
  viewer?: HelpRole,
): { body: HelpBodyBlock[]; relatedKeys: string[] } {
  const { html: rest, keys } = splitRelated(sanitiseHtml(muxEmbedsToLinks(html), 'team'));
  return { body: cutBlocks(rest, viewer), relatedKeys: keys };
}

function cutBlocks(clean: string, viewer?: HelpRole): HelpBodyBlock[] {
  const blocks: HelpBodyBlock[] = [];
  let last = 0;
  const push = (part: string) => {
    const t = part.trim();
    if (t) blocks.push({ kind: 'html', html: t });
  };
  for (const m of clean.matchAll(LONE_LINK_P)) {
    const url = decodeAttr(m[1] ?? m[2] ?? '');
    const id = muxPlaybackId(url);
    if (!id) continue;
    push(clean.slice(last, m.index));
    const role = muxVideoRole(url);
    if (!viewer || !role || role === viewer) blocks.push({ kind: 'video', playbackId: id });
    last = m.index + m[0].length;
  }
  push(clean.slice(last));
  return blocks;
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : whole;
    }
    return ENTITIES[e.toLowerCase()] ?? whole;
  });
}

/**
 * Plain text, for excerpts and comments: paragraphs and line breaks become
 * newlines, every tag goes, entities are decoded. The page renders it as
 * text (React escapes it), never as HTML.
 */
export function toPlainText(html: string): string {
  const withBreaks = html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h[1-6])>/gi, '\n');
  const text = sanitizeHtml(withBreaks, {
    allowedTags: [],
    allowedAttributes: {},
    nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript', 'iframe'],
  });
  return decodeEntities(text)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ---- What members write -------------------------------------------------------

/** C0/C1 controls (newline kept), zero-width characters and bidi overrides. */
const INVISIBLE = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/g;

/**
 * A member's typed text, made safe to store: Unicode-normalised, invisible
 * and control characters gone (newlines kept unless `oneLine`), runs of
 * spaces and blank lines collapsed, trimmed, cut to `max` characters.
 */
export function memberText(raw: unknown, max: number, oneLine = false): string {
  if (typeof raw !== 'string') return '';
  const text = raw
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(INVISIBLE, '')
    .replace(oneLine ? /\s+/g : /[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return [...text].slice(0, max).join('').trim();
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Plain text as the portal's wysiwyg HTML: every character escaped, each
 * blank-line block a paragraph, a single newline a line break. Nothing a
 * member types can become markup there.
 */
export function textToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/[&<>"']/g, (c) => ESCAPES[c]!).replace(/\n/g, '<br>')}</p>`)
    .join('');
}
