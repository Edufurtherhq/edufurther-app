import { portalFetch, type Portal } from './fakePortal';

/**
 * Tests only: fakePortal's reads plus the writes Feature requests makes
 * (users, votes, comments, new posts), shaped like ProductLift's API
 * (openapi.json, 2026-12-10). Nothing here reaches the real portal.
 */

export type WritePortal = Portal & {
  /** ProductLift users by email: their UUID key and name. */
  users: Record<string, { id: string; name: string; sso_uid?: string }>;
  /** Voter UUIDs per post key. */
  votes: Record<string, string[]>;
  /**
   * What PATCH /posts/{key} `tags` takes: names (openapi.json) or ids (its
   * MCP notes). Anything else is left off, as an unknown tag would be.
   */
  tagsBy?: 'names' | 'ids';
  /** PATCH answers `{ success: true }` only, no post: the tags must be read back. */
  patchBare?: boolean;
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

let made = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++made).padStart(12, '0')}`;

export function writePortal(base: Portal, over: Partial<WritePortal> = {}): WritePortal {
  return Object.assign(base, { users: {}, votes: {}, ...over });
}

/** A fetch answering reads (fakePortal) and writes; `calls` records every one. */
export function writeFetch(portal: WritePortal) {
  const reads = portalFetch(portal);
  const calls = reads.calls;
  const fn = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input.toString());
    const method = init?.method ?? 'GET';
    const path = url.pathname.replace(/^\/api\/v1/, '');
    if (portal.failWith) return reads.fn(input, init);

    if (method === 'GET' && path === '/users/find_by_email') {
      calls.push({ url, init });
      const u = portal.users[url.searchParams.get('email') ?? ''];
      return u
        ? json({ data: { id: u.id, name: u.name, role: 'member' } })
        : json({ message: 'User not found' }, 404);
    }
    const votes = /^\/posts\/([^/]+)\/votes$/.exec(path);
    if (method === 'GET' && votes) {
      calls.push({ url, init });
      return json({
        data: (portal.votes[votes[1]!] ?? []).map((id) => ({ voter: { id, name: 'Someone' } })),
      });
    }
    if (method === 'GET') return reads.fn(input, init);

    calls.push({ url, init });
    // A write as a user the portal doesn't have (say, deleted) finds nothing.
    const isUser = (id: unknown) => Object.values(portal.users).some((u) => u.id === id);
    const noUser = () => json({ message: 'No query results for model [User].' }, 404);
    if (method === 'POST' && path === '/users') {
      const b = JSON.parse(String(init?.body)) as { email: string; name: string; sso_uid: string };
      if (portal.users[b.email]) return json({ message: 'User already exists' }, 422);
      const id = uuid();
      portal.users[b.email] = { id, name: b.name, sso_uid: b.sso_uid };
      return json({ data: { id, name: b.name, role: 'member' } });
    }
    const vote = /^\/posts\/([^/]+)\/votes\/([^/]+)$/.exec(path);
    if (vote) {
      const [, key, user] = vote as unknown as [string, string, string];
      if (!portal.posts.some((p) => p.id === key))
        return json({ message: 'No query results' }, 404);
      if (!isUser(user)) return noUser();
      const list = (portal.votes[key] ??= []);
      if (method === 'POST') {
        if (list.includes(user))
          return json({ message: 'User has already voted for this post.' }, 422);
        list.push(user);
        return json({ data: { voter: { id: user } } });
      }
      if (!list.includes(user)) return json({ message: 'User has not voted yet.' }, 422);
      portal.votes[key] = list.filter((v) => v !== user);
      return json([]);
    }
    const comments = /^\/posts\/([^/]+)\/comments$/.exec(path);
    if (method === 'POST' && comments) {
      const b = JSON.parse(String(init?.body)) as { user_id: string; comment: string };
      if (!isUser(b.user_id)) return noUser();
      const author = Object.values(portal.users).find((u) => u.id === b.user_id);
      const c = {
        id: String(Date.now()),
        comment: b.comment,
        author: { name: author?.name ?? 'Someone', role: 'member' },
        created_at: '2026-12-10T12:00:00.000000Z',
      };
      (portal.comments[comments[1]!] ??= []).push(c);
      return json({ data: { ...c, formatted_comment: b.comment } });
    }
    const one = /^\/posts\/([^/]+)$/.exec(path);
    if (one && (method === 'PATCH' || method === 'DELETE')) {
      const p = portal.posts.find((x) => x.id === one[1]);
      if (!p) return json({ message: 'No query results' }, 404);
      if (method === 'DELETE') {
        portal.posts = portal.posts.filter((x) => x !== p);
        return json([]);
      }
      const b = JSON.parse(String(init?.body)) as { tags?: string[] };
      const known = portal.tags ?? {};
      const byName = Object.fromEntries(Object.entries(known).map(([id, n]) => [n, id]));
      if (b.tags)
        p.tags = b.tags.flatMap((t) => {
          const id = (portal.tagsBy ?? 'names') === 'names' ? byName[t] : known[t] ? t : undefined;
          return id ? [id] : [];
        });
      if (portal.patchBare) return json({ success: true });
      return json({
        data: { id: p.id, title: p.title, tags: (p.tags ?? []).map((id) => ({ id })) },
      });
    }
    if (method === 'POST' && path === '/posts') {
      const f = init?.body as FormData;
      if (!isUser(f.get('user_id'))) return noUser();
      const id = `rNew${portal.posts.length}`;
      const section = f.get('section_id');
      portal.posts.push({
        id,
        title: String(f.get('title')),
        description: String(f.get('description') ?? ''),
        tab_id: 17522,
        section_id: section ? Number(section) : null,
        status_id: Number(f.get('status_id')),
        categories: [Number(f.get('category_id'))],
        created_at: '2026-12-10T12:00:00.000000Z',
      });
      return json({
        data: { id, title: f.get('title'), votes_count: 0, moderation_status: 'approved' },
      });
    }
    return json({ message: 'Unknown write' }, 404);
  });
  return { fn, calls };
}
