# Third-Party Assets Notice

This repository includes visual assets that were not originally created by
the repository owner. These assets are **not covered by [LICENSE.md](../LICENSE.md)**:
they remain subject to the terms under which they were originally
obtained, listed below.

## Unsplash Photography

Some of the product/category photos in `public/products/` and
`public/categories/` are sourced from [Unsplash](https://unsplash.com) and
used under the [Unsplash License](https://unsplash.com/license):

- Free for commercial and non-commercial use
- No attribution legally required (though appreciated; see the table below
  where a credit is on file)
- Not compiled or redistributed as a standalone image library/service

## AI-Generated Images

The remaining photos in `public/products/` and `public/categories/` were
AI-generated. Output ownership/usage rights follow whichever generator
produced each image, under that generator's own terms of use.

Both categories are mixed within the same two folders; there's no
separate "AI" subfolder, so treat every file under `public/products/` and
`public/categories/` as third-party in origin rather than assuming any
one of them is safe to treat as original project content.

## Saudi Riyal Symbol

`public/currency/riyal-sar.svg` is the official Saudi Riyal symbol (Unicode
U+20C1), approved by King Salman on 2025-02-20 and adopted by the Saudi
Central Bank (SAMA). Sourced from
[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Saudi_Riyal_Symbol.svg),
which lists it as public domain (simple geometric design derived from an
official government-published specification, below the threshold of
originality for copyright). The path data is also inlined directly in
`src/components/storefront/riyal-symbol.tsx` (with `fill="currentColor"`
so it matches surrounding text/theme) rather than loaded as an `<img>`, so
this SVG file itself is kept mainly as the canonical reference copy of the
official design.

## Not third-party: generated/original assets

Everything else under `public/` is either originally authored for this
project or produced by this project's own scripts, and **is** covered by
`LICENSE.md` like the rest of the codebase, most notably the diamond
logo mark and geometric placeholder art (`public/logo/`,
`public/placeholders/`, `scripts/generate-placeholder-art.mjs` /
`scripts/generate-logo.mjs`) and the generic card-network icons
(`public/cards/`, deliberately not reproductions of the real trademarked
Visa/Mastercard logos).

## Fonts

`public/fonts/` (IBM Plex Sans, IBM Plex Sans Arabic) ships under the SIL
Open Font License 1.1; see the license files already alongside them
(`LICENSE-IBM-Plex-Sans.txt`, `LICENSE-IBM-Plex-Sans-Arabic.txt`) for the
full terms.

## Scope

This notice exists for transparency and accuracy. The restrictions in
`LICENSE.md` apply to the original code and content authored for this
project. They do not extend, override, or restrict rights in third-party
assets beyond what each asset's original license already provides:
someone could, for example, obtain the same Unsplash photos directly from
Unsplash under Unsplash's own terms, independent of this repository.

## Attribution

No per-image attribution is currently tracked. Unsplash's license doesn't
require it, and the product/category photos weren't logged by source at
the time they were added. If you can identify a specific photographer for
one of the Unsplash-sourced images, a PR adding a row here is welcome:

| File / Path | Source | Photographer / Credit |
|---|---|---|
