'use client';

import { useState } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import { track } from '@/lib/analytics/track';
import { helpEnabled } from '@/lib/config/help';
import { HOW_THIS_WORKS, type HowThisWorksPlace } from '@/lib/config/helpArticles';
import { HELP_COPY } from '@/lib/copy/help';
import { viewerRole } from '@/lib/utils/access';
import type { Viewer } from '@/types/mentor';
import type { HowThisWorksPanelProps } from './HowThisWorksPanel';

type Member = Extract<Viewer, { kind: 'member' }>;

// The panel and the article it draws (sanitiser, video player) load on open,
// not with the screen (performance budget: /explore's booking modal carries one).
const HowThisWorksPanel = lazyPart<HowThisWorksPanelProps>(
  () => import('./HowThisWorksPanel').then((m) => m.HowThisWorksPanel),
  { close: (p) => p.onClose() },
);

/**
 * Whether a screen shows its "How this works": Help is on, and the viewer is a
 * member of the role the article is written for (HOW_THIS_WORKS). The page
 * decides with this and places the button only then, so no empty row or
 * wrapper is ever drawn around a button that isn't there.
 */
export function showHowThisWorks(place: HowThisWorksPlace, member: Member | null): boolean {
  return helpEnabled() && !!member && viewerRole(member) === HOW_THIS_WORKS[place].role;
}

/**
 * A screen's "How this works": a quiet text button that opens its Help article
 * in the panel (HelpPanel), over the screen. Placed only when
 * showHowThisWorks says so, so the reader is the article's own role. `label`
 * names the article instead, where "How this works" wouldn't say what opens.
 */
export function HowThisWorks({ place, label }: { place: HowThisWorksPlace; label?: string }) {
  const [open, setOpen] = useState(false);
  const { key: articleKey, role } = HOW_THIS_WORKS[place];
  return (
    <>
      <Button
        variant="text"
        size="small"
        icon="help"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          track('help_opened', {
            from: 'how_this_works',
            to: 'article',
            role,
            article: articleKey,
          });
        }}
      >
        {label ?? HELP_COPY.panel.title}
      </Button>
      {open && <HowThisWorksPanel first={articleKey} role={role} onClose={() => setOpen(false)} />}
    </>
  );
}
