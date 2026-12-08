---
type: module
path: "@root/website/Theme/Catalogue.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Theme.Catalogue]
---

# Theme.Catalogue

## Purpose

The styles of the API catalogue: the sticky toolbar, the chips in their pressed and unpressed states, the kind token pills, the status dots and badges, the layer and module blocks, and the two-column list of rows. Its status tones are read from `Theme.Api`, so the catalogue and the reference pages show the same colours.

## Interface

### Signatures

```pudu
const ROOT: Str
const SEARCH_MARK: Str = "url(\"data:image/svg+xml,...\")"
const STATUS_TONES: Array[(Str, Str)] = [("stable", STABLE_TONE), ("preview", UNSTABLE_TONE), ("deprecated", DEPRECATED_TONE)]
fn inside(selector: Str) -> Str { ROOT + " " + selector }
fn toolRules() -> Array[S.Statement]
fn chipRules() -> Array[S.Statement]
fn glyphRules() -> Array[S.Statement]
fn statusRules() -> Array[S.Statement]
fn groupRules() -> Array[S.Statement]
fn rowRules() -> Array[S.Statement]
fn responsiveRules() -> Array[S.Statement]
export fn sheet() -> Array[S.Statement]
```

## Algorithm

`ROOT` is `.content .smf-api`, and `inside` scopes every selector under it, so no other page receives these rules. The module imports `DEPRECATED_TONE`, `STABLE_TONE`, and `UNSTABLE_TONE` from `Theme.Api`, and `rule` from `Theme.Rule`.

`toolRules` makes the toolbar a two-column grid, with the search field taking the spare width and the layer select beside it. The toolbar is sticky at `var(--bar-height)`, so it stays directly under the top bar while the list scrolls, with a page-coloured background and a raised stacking order. The search field is a 48 pixel pill; its magnifier is a mask painted in `--quaternary-contrast`, ignoring the pointer. Focus draws a ring in `--banner-ink`.

`chipRules` lays the two chip rows out as wrapping flex lines. A chip is a 32 pixel pill; a span chip, which the script has not yet upgraded, shows the default cursor. A pressed chip (`aria-pressed` true) uses the default look. An unpressed chip (`aria-pressed="false"`) fades to 45 percent opacity, takes a dashed border, and strikes through its label. The status dot is 10 pixels wide, and the count sits at the right, with tabular figures.

`glyphRules` styles the kind token as a 20 pixel monospace pill with a tinted background. Each kind gets a rule that sets `--kind` to `light-dark(light, dark)` from its `KINDS` entry, so the colours come from `Catalogue.Kind` and not from this module.

`statusRules` styles the badges and dots. Each status in `STATUS_TONES` sets `--tone` to a tone from `Theme.Api`: `STABLE_TONE` for stable, `UNSTABLE_TONE` for preview, `DEPRECATED_TONE` for deprecated. The badge text uses that tone over a 12 percent tint, and the dot is filled with it.

`groupRules` spaces the layer sections, gives each layer heading a scroll margin of 140 pixels so an anchor clears the sticky toolbar, and draws each module block under a hairline. The module name is monospace, and the root prefix is faded.

`rowRules` shows the empty-state line only while the root has the `is-empty` class, which the script sets when no row matches, and hides it otherwise. It lays the rows out in a grid of columns at least 320 pixels wide. Each row lights up on hover. The `hidden` property hides items, modules, and groups, which is how the filter removes them. The head holds the token, the name, and the badge in a flex line; a deprecated row (`.smf-api-item.is-deprecated`) strikes its name through, and the description beneath it keeps its weight. The description is indented 54 pixels, so it aligns under the name and not under the token.

`responsiveRules` applies below 640 pixels. The toolbar stacks into one column, the count takes its own line, and the description is no longer indented.

`sheet` concatenates the seven groups in the order toolbar, chips, glyphs, statuses, groups, rows, responsive.

## Negative Logic (Prohibited Paths)

- Never set a token colour outside `light-dark()` with the pair from `KINDS`; the two themes must read the same table.
- Never style a row by its name or text; rows are styled by their classes and structure.
- Never show the empty-state line without the root's `is-empty` class.
- Never strike through a row's description; only the name of a deprecated row is struck through.
- Never leave a chip without a visible pressed or unpressed state; the state must not rely on colour alone.
- Never add a rule outside `ROOT`, which is `.content .smf-api`.
- Never set a status tone outside the three `Theme.Api` constants; the catalogue and the reference pages must agree.

## Grill Log

- **Q:** Why read the token colours from the kind table instead of writing them here?
  **A:** The colours belong to the kinds, and the catalogue, the reference pages, and the legend all need the same values. Keeping one pair in `KINDS` stops the three from drifting apart. _Rejected:_ hard-coded colours in this stylesheet. _Resolved._
- **Q:** Why put the description under the name rather than beside it?
  **A:** Beside the name the descriptions truncate at narrow widths, while beneath the name they wrap in full on any screen. _Rejected:_ a three-column row with the description last. _Resolved._
- **Q:** Why strike through only the name of a deprecated row?
  **A:** The strike shows the name is no longer the recommended choice, and the description still tells the reader what it was and what replaces it. _Rejected:_ striking the whole row, which made the replacement note hard to read. _Resolved._

## Referenced by

[[src/website/Styles]]
[[src/website/Catalogue/Kind]]
[[src/website/_MOC]]
