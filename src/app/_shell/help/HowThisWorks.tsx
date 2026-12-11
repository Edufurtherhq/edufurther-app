'use client';

import { useState } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import { track } from '@/lib/analytics/track';
import { helpEnabled } from '@/lib/config/help';
import { HOW_THIS_WORKS, type HowThisWorksPlace } from '@/lib/config/helpArticles';
import { HELP_COPY } from '@/lib/copy/help';
import type { HowThisWorksPanelProps } from './HowThisWorksPanel';
import { useHelpContact } from './useHelpContact';

// The panel and the article it draws (sanitiser, video player) load on open,
// not with the screen (performance budget: /explore's booking modal carries one).
const HowThisWorksPanel = lazyPart<HowThisWorksPanelProps>(
  () => import('./HowThisWorksPanel').then((m) => m.HowThisWorksPanel),
  { close: (p) => p.onClose() },
);

/**
 * A screen's "How this works": a quiet text button that opens its Help article
 * in the panel (HelpPanel), over the screen. The article per screen comes from
 * HOW_THIS_WORKS, with the role it is written for: only that role sees the
 * button, and only while Help is on (a guest has no Help role).
 */
export function HowThisWorks({ place }: { place: HowThisWorksPlace }) {
  // The flag first, so a screen with Help off reads nothing of the viewer here.
  return helpEnabled() ? <HowThisWorksButton place={place} /> : null;
}

function HowThisWorksButton({ place }: { place: HowThisWorksPlace }) {
  const { role } = useHelpContact();
  const [open, setOpen] = useState(false);
  const { key: articleKey, role: audience } = HOW_THIS_WORKS[place];
  if (role !== audience) return null;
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
        {HELP_COPY.panel.title}
      </Button>
      {open && <HowThisWorksPanel first={articleKey} role={role} onClose={() => setOpen(false)} />}
    </>
  );
}
