import 'server-only';
import { revalidateTag } from 'next/cache';
import { ProductLiftError, plGet, plSend } from './client';
import { testUserFields } from './config';

/**
 * Votes and comments are written as the member's own ProductLift user (a
 * UUID). Found by email, else created silently (no invite, no password, so
 * ProductLift sends nothing) with `sso_uid` = the Supabase user id. The id is
 * kept per member: in this instance's memory, and in the shared Data Cache
 * under `member:{supabase id}` for a day.
 */

/** A verified member; `name` is asked for only when a user is created. */
export type Member = { id: string; email: string; name: () => Promise<string | null> };

/** Never more than this many ids in one instance's memory. */
const MEMORY_MAX = 500;
const known = new Map<string, string>();

function remember(memberId: string, key: string) {
  if (known.size >= MEMORY_MAX) known.delete(known.keys().next().value!);
  known.set(memberId, key);
}

/** For tests: forget every member. */
export function forgetMembers() {
  known.clear();
}

type Obj = Record<string, unknown>;
const userKey = (body: unknown): string | null => {
  const data = (body && typeof body === 'object' ? (body as Obj).data : null) as Obj | null;
  const id = data && typeof data.id === 'string' ? data.id : '';
  return /^[0-9a-f-]{36}$/i.test(id) ? id : null;
};

const DAY = 24 * 60 * 60;

async function findByEmail(member: Member): Promise<string | null> {
  try {
    const body = await plGet<Obj>(
      '/users/find_by_email',
      { email: member.email },
      { revalidate: DAY, tags: [`member:${member.id}`] },
    );
    return userKey(body);
  } catch (e) {
    if (e instanceof ProductLiftError && e.kind === 'not_found') return null;
    throw e;
  }
}

/**
 * The member's ProductLift user id, or null when they have none and `create`
 * is off (a read: no account is made just to look).
 */
export async function memberKey(member: Member, create: boolean): Promise<string | null> {
  const cached = known.get(member.id);
  if (cached) return cached;
  const found = await findByEmail(member);
  if (found) {
    remember(member.id, found);
    return found;
  }
  if (!create) return null;
  let made: string | null = null;
  try {
    made = userKey(
      await plSend<Obj>('POST', '/users', {
        email: member.email,
        role: 'member',
        // ProductLift makes one from the email when there's none: never show that.
        name: (await member.name()) ?? 'Member',
        sso_uid: member.id,
        skip_email: true,
        verified: true,
        ...testUserFields(),
      }),
    );
  } catch (e) {
    // Made meanwhile (another tab, another write): read it again, uncached.
    if (!(e instanceof ProductLiftError && e.kind === 'rejected')) throw e;
  }
  // The lookup above may be cached as "none": drop it either way.
  revalidateTag(`member:${member.id}`, { expire: 0 });
  if (!made) made = await findByEmail(member);
  if (!made) throw new ProductLiftError('upstream');
  remember(member.id, made);
  return made;
}

/**
 * A write as the member's ProductLift user. The kept id can name a user
 * ProductLift no longer has (deleted on the portal; the lookup is kept for a
 * day), and a write with it answers 404. Then the id is dropped, looked up
 * again uncached (made if need be) and the write tried once more. A 404 with
 * the same id is the write's own (say, the post is gone) and is passed on.
 */
export async function asMember<T>(member: Member, write: (user: string) => Promise<T>): Promise<T> {
  const user = (await memberKey(member, true))!;
  try {
    return await write(user);
  } catch (e) {
    if (!(e instanceof ProductLiftError && e.kind === 'not_found')) throw e;
    known.delete(member.id);
    revalidateTag(`member:${member.id}`, { expire: 0 });
    const fresh = (await memberKey(member, true))!;
    if (fresh === user) throw e;
    console.warn('[help] ProductLift user for a member was stale; looked up again');
    return write(fresh);
  }
}
