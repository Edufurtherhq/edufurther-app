import { wrapFontVariables } from './fonts';
import wrap from './wrap.module.css';

/**
 * The wrap's shared styling (ADR 0015). The wrap's root element (the letter
 * dialog, the carousel, the platform wrap) applies `wrapRootClassName`, which
 * sets the --ff-wrap-* fonts and the --font-wrap-* role stacks; inside it, use
 * `wrap.disp`, `wrap.head`, `wrap.ital`, `wrap.mono`, `wrap.pf`, `wrap.air`,
 * `wrap.caret` and the motion classes. Import only from code-split wrap code,
 * never from a layout, so the fonts load only when the wrap mounts.
 */
export { wrap };
export { useWrapFontsReady } from './fontsReady';
export const wrapRootClassName = `${wrapFontVariables} ${wrap.root}`;
