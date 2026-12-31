import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';

// Loaded when it opens: one declaration for the mentee's Home and Settings ›
// Education. Apart from OwnerItemEditor.lazy, since importing a lazy part also
// preloads it on idle: a mentee never downloads the mentor's editors.
export const EducationEditor = lazyPart(
  () => import('./EducationEditor').then((m) => m.EducationEditor),
  { close: (p) => p.onClose() },
);
