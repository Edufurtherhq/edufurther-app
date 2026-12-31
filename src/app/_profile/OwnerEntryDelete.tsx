'use client';

import { DeleteEntryConfirm } from '@/components/templates/DeleteEntryConfirm/DeleteEntryConfirm';
import { useAwardEdit, useEducationEdit } from '@/lib/api/data/profileEntries';

type Props = {
  target: { kind: 'award' | 'education'; id: string };
  userId: string;
  onClose: () => void;
  /** After the delete landed and the profile refetched. */
  onDeleted: () => void;
};

/** The owner's delete confirm for a degree or an award, with its request. */
export function OwnerEntryDelete({ target, userId, onClose, onDeleted }: Props) {
  const awards = useAwardEdit(userId);
  const education = useEducationEdit(userId);
  const edit = target.kind === 'award' ? awards : education;
  return (
    <DeleteEntryConfirm
      kind={target.kind}
      pending={edit.removing}
      error={edit.error}
      onKeep={onClose}
      onConfirm={() =>
        target.kind === 'award'
          ? awards.removeAward(target.id, onDeleted)
          : education.removeEducation(target.id, onDeleted)
      }
    />
  );
}
