import type { IconName } from '@/components/atoms/Icon/iconNames';

/**
 * Each help area's glyph, by topic slug (LetterV2 TOPICS), for the letter's
 * topics scene and the Platform wrap's. An area the design didn't draw takes
 * a generic one, so a new slug from the server never breaks a scene.
 */
const ICONS: Readonly<Record<string, IconName>> = {
  'document-preparation': 'description',
  'scholarships-financial-aid': 'payments',
  'school-selection': 'school',
  // v2's canonical topic: school and program selection as one.
  'school-program-selection': 'school',
  'interview-preparation': 'forum',
  'test-preparation': 'edit_note',
};

export const topicIcon = (slug: string): IconName => ICONS[slug] ?? 'lightbulb';
