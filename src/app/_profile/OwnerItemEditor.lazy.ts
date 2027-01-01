import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';

// The owner's dialogs, loaded when they open (350 kB first-load budget): one
// declaration for the Mentor Profile and Settings › Expertise. A failed load
// closes the dialog, so its opener works again.
export const OwnerItemEditor = lazyPart(
  () => import('./OwnerItemEditor').then((m) => m.OwnerItemEditor),
  { close: (p) => p.onClose() },
);
export const OwnerEntryDelete = lazyPart(
  () => import('./OwnerEntryDelete').then((m) => m.OwnerEntryDelete),
  { close: (p) => p.onClose() },
);
