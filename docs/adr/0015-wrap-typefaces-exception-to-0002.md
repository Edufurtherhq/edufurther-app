# 0015. Wrap typefaces: the year-end wrap is the one exception to ADR 0002

- Status: Accepted
- Date: 2026-12-11
- Deciders: product (owner, 2026-12-11); frontend session (Mentor Wrap 2026, PRD 32)
- Amends: [0002](0002-one-typeface-dm-sans.md) (adds one scoped exception; DM Sans stays the app's only text face)

## Context and problem statement

Mentor Wrap 2026 (PRD 32) is a once-a-year piece: a letter dialog over Mentor Home, a
shareable carousel and a platform wrap. The design (LetterV2.dc.html) sets it in three
display faces the app does not have: **Bricolage Grotesque** (variable, opsz + wght
400–800) for headlines and big numbers, **Instrument Serif** italic for asides, and **DM
Mono** 400/500 for labels. ADR 0002 says the product uses DM Sans for everything. Product
decided on 2026-12-11 that the wrap keeps its three faces, and that they must not reach
normal app pages.

## Decision drivers

- The wrap should look like the design: it is a keepsake, shared outside the app.
- Normal pages must not pay for it: no extra bytes, no preload, no new request.
- Self-hosted like every other font (no request to Google at build or run time).
- Names and Nigerian letters still render (ADR 0002's gap file).

## Considered options

1. Set the wrap in DM Sans (no exception).
2. Load the three faces app-wide from `app/fonts.ts`, like DM Sans.
3. **Load them only inside the wrap, from a module only wrap code imports.**

## Decision

Option 3 (product, 2026-12-11).

- **Files**: Latin subsets (the same coverage list as DM Sans) cut from google/fonts at the
  pinned commit by `python scripts/fonts/build_fonts.py <dir> wrap`, into `src/app/fonts/`
  with their OFL licences (`OFL-bricolagegrotesque.txt`, `OFL-instrumentserif.txt`,
  `OFL-dmmono.txt`). Bricolage keeps opsz 12–96 and wght 400–800, width pinned to default.
- **Scoping**: `src/styles/wrap/fonts.ts` declares them with next/font/local as
  `--ff-wrap-display`, `--ff-wrap-serif`, `--ff-wrap-mono`. Only wrap code imports it,
  through `src/styles/wrap` (`wrapRootClassName`, `wrap.*` classes), and only from code
  that is code-split (`next/dynamic` / a lazy import, or a wrap-only route). Never from
  `app/layout.tsx` or `app/fonts.ts`. The @font-face rules then live in the wrap chunk's
  CSS, and a browser fetches a file only when wrap text renders.
- **Loading**: `preload: false` on all three, so the page that hosts the wrap (Mentor
  Home) does not preload files most visits never use. `display: swap` with next/font's
  metric-matched fallback: text shows at once and barely moves when the face arrives.
- **Role stacks** are set on the wrap root (not `:root`, where the variables don't exist):
  Inter's gap file first, as in ADR 0002, then the wrap face. A wrap face's variable already
  ends in next/font's metric-matched fallback (Arial, or Times New Roman for the serif), so a
  character neither the gap file nor the face has draws in that fallback, not DM Sans.
  Bricolage lacks ṣ ṅ, the West African letters and Ə Ŀ Ĕ Ŏ; Instrument Serif and DM Mono lack
  the dot-below letters and ₦ too, and both lack the arrows ← → ↑ ↓ (draw arrows with the
  Icon font in these roles).
- **Colours** the wrap adds live in `src/styles/tokens/wrap.css` (gold ramp, bright mint,
  violet, paper grounds), reusing every colour the app already names. Every one is named
  `--wrap-*`, so it can't collide with a DS ramp step on re-import or be borrowed by another
  screen.
- **Focus ring**: two-tone, white inside navy, not the design's gold (1.5-2:1 on the paper
  grounds; WCAG asks 3:1).

## Consequences

- Weight, all of it only inside the wrap: Bricolage 101 KB, Instrument Serif italic 26 KB
  (upright 25 KB, declared so upright text never borrows the italic; fetched only if
  used), DM Mono 18 KB + 18 KB. A full letter fetches about 163 KB once, then from cache.
  Normal pages: no wrap font bytes, checked in the production build (no wrap font in any
  page's preload or initial CSS). The one shared cost: the six wrap icons in the single
  Material Symbols subset every page preloads (+1.1 KB).
- The first wrap scene can show the fallback for a moment on a slow connection. The letter
  may warm the files (`document.fonts.load`) while its envelope animates.
- A second "exception" is not a precedent: any other screen wanting these faces needs its
  own ADR. The wrap's files go when the wrap does; delete them with its code.
- Rebuilding: `build_fonts.py ... wrap` rebuilds only these four files; the `text` group
  (DM Sans + Inter gaps) is untouched by it.
