'use client';

import {
  PopoverPanel,
  type PopoverPanelProps,
} from '@/components/molecules/PopoverPanel/PopoverPanel';
import { BottomSheet } from '@/components/templates/BottomSheet/BottomSheet';
import { useIsNarrow } from '@/lib/utils/narrow';

type PopoverProps = Omit<PopoverPanelProps, 'fill'>;

/**
 * A panel for reading that opens from a button (Admin Analytics.dc.html alerts):
 * `PopoverPanel` under the button on desktop, the shared `BottomSheet` on phones.
 */
export function Popover(props: PopoverProps) {
  const phone = useIsNarrow();
  if (!phone) return <PopoverPanel {...props} />;
  return (
    <BottomSheet title={props.title} id={props.id} onClose={props.onClose}>
      {props.children}
    </BottomSheet>
  );
}
