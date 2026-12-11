import type { FeatureRequest, FeatureRequestDetail } from '@/types/help';

/** Feature requests for the view tests and stories (no network). */
export function request(over: Partial<FeatureRequest> = {}): FeatureRequest {
  return {
    key: 'remind-me-by-whatsapp',
    title: 'Remind me by WhatsApp',
    excerpt: 'A message an hour before a session, where I already am.',
    status: 'review',
    statusLabel: 'Under review',
    statusTone: 'pending',
    type: 'New feature',
    category: 'Sessions',
    votes: 17,
    comments: 2,
    createdAt: '2026-11-02T10:00:00Z',
    ...over,
  };
}

export const REQUESTS: FeatureRequest[] = [
  request(),
  request({
    key: 'dark-mode',
    title: 'Dark mode',
    excerpt: '',
    status: 'planned',
    statusLabel: 'Planned',
    statusTone: 'progress',
    votes: 9,
    comments: 0,
  }),
  request({
    key: 'calendar-sync',
    title: 'Sync with Outlook',
    status: 'shipped',
    statusLabel: 'Shipped',
    statusTone: 'success',
    category: null,
    votes: 1,
    comments: 1,
  }),
];

export function detail(over: Partial<FeatureRequestDetail> = {}): FeatureRequestDetail {
  return {
    request: { ...request(), body: [{ kind: 'html', html: '<p>Email is easy to miss.</p>' }] },
    comments: [
      {
        id: 'c1',
        author: 'Kemi O.',
        team: false,
        body: 'Yes please, I miss emails.',
        createdAt: '2026-11-03T09:00:00Z',
        parentId: null,
      },
      {
        id: 'c2',
        author: 'EduFurther team',
        team: true,
        body: 'Thanks, we are looking at it.',
        createdAt: '2026-11-04T09:00:00Z',
        parentId: null,
      },
    ],
    writable: true,
    ...over,
  };
}
