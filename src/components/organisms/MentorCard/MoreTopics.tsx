'use client';

import { useId, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/atoms/Icon/Icon';
import { PopoverPanel } from '@/components/molecules/PopoverPanel/PopoverPanel';
import { TopicGroups } from '@/components/molecules/TopicGroups/TopicGroups';
import { useIsNarrow } from '@/lib/utils/narrow';
import type { Mentor } from '@/types/mentor';
import styles from './MentorCard.module.css';

type MoreTopicsProps = {
  mentor: Mentor;
  /** How many chips the card already shows. */
  hidden: number;
  /**
   * Phones: the page opens the sheet (a dialog lives at the page, never in a
   * card). Without it the popover is used at every width.
   */
  onOpenSheet?: (mentor: Mentor) => void;
};

/**
 * "+N" after a card's first three topics (MentorCard.dc.html `topicsMore=popover`):
 * a popover with every area, grouped, on desktop; the page's sheet on phones.
 * The panel is the app's own (PopoverPanel), as wide as the card.
 */
export function MoreTopics({ mentor: m, hidden, onOpenSheet }: MoreTopicsProps) {
  const phone = useIsNarrow();
  const sheet = phone ? onOpenSheet : undefined;
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    // The list's last item, so the chips keep a real list box (no display: contents).
    <li className={styles.moreWrap}>
      <button
        ref={trigger}
        type="button"
        className={styles.more}
        aria-haspopup="dialog"
        // Phones with a sheet: the page opens the dialog, so no expand state here.
        {...(!sheet && { 'aria-expanded': open, 'aria-controls': open ? id : undefined })}
        // Starts with what it shows, so "click plus 2" finds it (WCAG 2.5.3).
        aria-label={`+${hidden}: show all ${m.topics.length} areas ${m.firstName} helps with`}
        onClick={() => (sheet ? sheet(m) : setOpen((o) => !o))}
      >
        +{hidden}
      </button>
      {open && (
        <PopoverPanel
          title={`${m.firstName} can help with`}
          id={id}
          triggerRef={trigger}
          onClose={() => setOpen(false)}
          fill
        >
          <div className={styles.allTopics}>
            <TopicGroups topics={m.topics} />
            <Link href={m.profileHref} prefetch={false} className={styles.popoverLink}>
              View profile
              <Icon name="arrow_forward" size={16} />
            </Link>
          </div>
        </PopoverPanel>
      )}
    </li>
  );
}
