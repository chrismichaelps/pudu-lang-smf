---
type: module
path: "@root/website/Theme/Api.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Theme.Api]
---

# Theme.Api

## Purpose

Reference page headings with stability badges (stable, unstable, deprecated), and lifecycle notices with the mascot drawing on the right.

## Interface

### Signatures

```pudu
export const DEPRECATED_TONE: Str
export const UNSTABLE_TONE: Str
export const STABLE_TONE: Str
const NOTICE_ART: Str
fn headingRules() -> Array[S.Statement]
fn noticeRules() -> Array[S.Statement]
export fn sheet() -> Array[S.Statement]
```

## Algorithm

The three tone constants are exported because `Theme.Catalogue` uses them for the catalogue's status dots and badges, so both pages share one palette.

`sheet` concatenates `headingRules` and `noticeRules`, in that order. `headingRules` lays the heading out as a wrapping flex row: the kind line takes the full width above the page name, and the name and its badges share the rest. Each badge is a pill with its tone: `.api-badge-stable` uses `STABLE_TONE`, `.api-badge-unstable` uses `UNSTABLE_TONE`, and `.api-badge-deprecated` uses `DEPRECATED_TONE`, each mixed with the page background so the badge reads on both themes. A `.api-since` chip shows the version a declaration appeared in, and member badges inside the summary tables shrink to fit a table row.

`noticeRules` draws a lifecycle notice as a tinted panel with a coloured bar on the left. Its right edge keeps `NOTICE_ART` free for the drawing, which is placed as a background image: `banners/notice-unstable.svg` for unstable notices and `banners/notice-deprecated.svg` for deprecated notices, both written by `Banners` from the notice table. A `!` glyph sits in the left padding, and the drawing and the glyph are both hidden under 560 pixels, where the notice keeps only its text.

## Negative Logic (Prohibited Paths)

- Never write a badge or notice colour literal outside the tone constants; a stability state changes in one place.
- Never place a notice drawing from a path other than the `banners/` folder; `Banners` writes the drawings there.
- Never style the badges with a fill that ignores the page background; the mixed tone keeps them legible in the dark theme.

## Grill Log

- **Q:** Why show stability as a badge beside the heading rather than in the summary text?
  **A:** A reader scanning a reference page sees the stability of a declaration before reading its signature, and a summary table can carry the same badge at a smaller size. _Rejected:_ a stability sentence in the body, which a reader has to reach before deciding whether the API is safe to use.
- **Q:** Why draw the notices with the mascot instead of an icon font glyph?
  **A:** The notices use the same drawings as the page banners, so a deprecation reads as part of the same site and needs no separate icon set. _Rejected:_ a generic warning icon, which the rest of the site does not use.
- **Q:** Why keep a separate tone for deprecated declarations?
  **A:** A deprecated declaration has a replacement and needs action, so it takes a warmer tone than an unstable one that is only feature-gated. _Rejected:_ one warning tone for both states, which hides which one needs a change.

## Related

- [[src/website/Theme/Prose]] — the reading type and tables that the reference content sits in.
- [[src/website/Banners]] — writes the notice drawings this sheet places.
- [[src/website/Art/Props]] — the `Deprecation` and `Gated` scenes.

## Referenced by

[[src/website/_MOC]]
[[src/website/Styles]]
[[src/website/Theme/Catalogue]]
