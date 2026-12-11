import type { WhatsNew } from '@/types/help';

/** Whats new.dc.html's sample content, as GET /api/help/whats-new returns it. */
export const WHATS_NEW: WhatsNew = {
  updates: [
    {
      key: 'u1',
      title: 'Unread chats on Messages',
      summary: 'The Messages badge now counts chats with something new, not every single message.',
      tag: 'new',
      tagLabel: 'New',
      tagTone: 'progress',
      date: '2026-12-03T09:00:00Z',
    },
    {
      key: 'u2',
      title: 'Faster pages',
      summary: 'Pages open faster, most of all on phones.',
      tag: 'improved',
      tagLabel: 'Improved',
      tagTone: 'success',
      date: '2026-12-01T09:00:00Z',
    },
    {
      key: 'u3',
      title: 'Starts in, Live now',
      summary: 'Your next session shows a countdown, then Live now, so you know when to join.',
      tag: 'new',
      tagLabel: 'New',
      tagTone: 'progress',
      date: '2026-11-25T09:00:00Z',
    },
    {
      key: 'u4',
      title: 'Times in your time zone',
      summary: 'Some booking emails showed the wrong time zone. They now match the app.',
      tag: 'fixed',
      tagLabel: 'Fixed',
      tagTone: 'pending',
      date: '2026-11-21T09:00:00Z',
    },
  ],
  lanes: [
    {
      id: 'progress',
      label: 'In progress',
      tone: 'success',
      items: [
        {
          key: 'r1',
          title: 'Help centre',
          summary: 'How-tos with short videos, feature requests and updates.',
        },
        {
          key: 'r2',
          title: 'Support chat',
          summary: 'Message the EduFurther team from anywhere in the app.',
        },
      ],
    },
    {
      id: 'planned',
      label: 'Planned',
      tone: 'progress',
      items: [
        {
          key: 'r3',
          title: 'WhatsApp reminders',
          summary: 'A reminder before each session. The most-voted request.',
        },
        {
          key: 'r4',
          title: 'Saved CV for bookings',
          summary: 'Upload once, attach it to any request.',
        },
      ],
    },
    {
      id: 'shipped',
      label: 'Shipped recently',
      tone: 'success',
      items: [
        {
          key: 'r5',
          title: 'Unread chats on Messages',
          summary: 'The badge counts chats with something new.',
        },
        {
          key: 'r6',
          title: 'Starts in, Live now',
          summary: 'Your next session shows when it starts and when it’s live.',
        },
      ],
    },
  ],
};
