import { mockChats, mockUnread } from './messages';

describe('mock unread counts', () => {
  it.each(['mentee', 'mentor'] as const)(
    'the badge and the inbox agree for a %s, chats counted apart from messages',
    (role) => {
      const inbox = mockChats(role, false);
      const unread = mockUnread(role, false);
      expect(unread).toEqual({ total: inbox.total_unread, chats: inbox.unread_chats });
      expect(unread.chats).toBe(inbox.data.filter((r) => r.unread > 0).length);
      expect(unread.chats).toBeGreaterThan(0);
      expect(unread.chats).toBeLessThanOrEqual(unread.total);
    },
  );

  it('nothing unread in the empty inbox', () => {
    expect(mockUnread('mentee', true)).toEqual({ total: 0, chats: 0 });
  });
});
