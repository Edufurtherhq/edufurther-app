import { forwardRef, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

type ExternalLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'target' | 'rel' | 'aria-label' | 'children'
> & {
  href: string;
  /** The words on screen; the name read out is "{label} (opens in a new tab)". */
  label: string;
  /** What's drawn (the label plus any icon); the label alone when left out. */
  children?: ReactNode;
  /** False draws a same-tab link: for a caller whose link is in-app some of the time. */
  newTab?: boolean;
};

/**
 * The attributes of a link that opens a new tab, for a link drawn by another
 * component (a ButtonAnchor). The new-tab words are part of one aria-label
 * string: an .sr-only piece led by a space can lose them (failure log #51).
 */
export function newTabProps(label: string) {
  return {
    target: '_blank',
    rel: 'noopener noreferrer',
    // A drawn "↗" says the same as the words, so it isn't read out as an arrow.
    'aria-label': `${label.replace(/\s*↗$/, '')} (opens in a new tab)`,
  } as const;
}

/** The drawn label of a link that opens a new tab: "Join ↗" (newTabProps keeps the arrow out of its name). */
export const newTabLabel = (label: string) => `${label} ↗`;

/**
 * A link to one of our routes that records something when followed (Join and
 * Rejoin): a new tab unless `sameWindow`, and the page is told it was
 * followed. The one shape for every such link, drawn by any component
 * through followLinkProps.
 */
export type FollowLink = {
  href: string;
  /**
   * Told when the link is followed, by a click or a middle-click. A click may
   * `preventDefault` to ask first; a middle-click opens the tab it was asked to.
   */
  onFollow?: (e?: MouseEvent<HTMLAnchorElement>) => void;
  /**
   * Open in this window, not a new tab: the installed iPhone app, where a new
   * tab is an in-app sheet signed into nothing (ADR 0013).
   */
  sameWindow?: boolean;
};

/** The attributes of a FollowLink, for an `<a>` or a ButtonAnchor. */
export function followLinkProps(way: FollowLink, label: string) {
  return {
    href: way.href,
    ...(way.sameWindow ? {} : newTabProps(label)),
    onClick: way.onFollow,
    // A middle-click opens a tab too, and is an arrival like a click.
    onAuxClick: (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.button === 1) way.onFollow?.(e);
    },
  };
}

/** A FollowLink's drawn label: with the new-tab arrow, unless it opens in this window. */
export const followLabel = (way: FollowLink, label: string) =>
  way.sameWindow ? label : newTabLabel(label);

/**
 * Every link that opens a new tab. The new-tab words are part of one
 * aria-label string: an .sr-only piece led by a space can lose them (failure
 * log #51). The look is the caller's, through `className`.
 */
export const ExternalLink = forwardRef<HTMLAnchorElement, ExternalLinkProps>(function ExternalLink(
  { label, children, newTab = true, ...rest },
  ref,
) {
  return (
    <a ref={ref} {...rest} {...(newTab ? newTabProps(label) : {})}>
      {children ?? label}
    </a>
  );
});
