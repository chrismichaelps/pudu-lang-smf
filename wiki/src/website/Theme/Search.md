---
type: module
path: "@root/website/Theme/Search.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Theme.Search]
---

# Theme.Search

## Purpose

The search field in the top bar, the floating dialog it opens, and the result rows inside that dialog.

## Interface

### Signatures

```pudu
const WASH: Str
const WASH_STRONG: Str
const ROW_ACTIVE: Str
fn fieldRules() -> Array[S.Statement]
fn dialogRules() -> Array[S.Statement]
fn resultRules() -> Array[S.Statement]
fn responsiveRules() -> Array[S.Statement]
export fn sheet() -> Array[S.Statement]
```

## Algorithm

`fieldRules` styles the top-bar field, `.smf-bar-search`, as a borderless pill with a magnifier icon, a label, and a shortcut hint in `.smf-bar-keys`. Its fill is the `WASH` tint, which deepens to `WASH_STRONG` on hover. The hint sits on a light key cap with no outline. `dialogRules` styles the dialog, `.smf-search`, as a fixed full-viewport layer with a blurred scrim and a floating panel. The panel has rounded corners, a soft shadow, and the `smf-search-in` entry keyframes. The input takes the top of the panel with no border or outline, and the Escape hint is a small pill. `resultRules` styles the result list, which sits under a single top rule. Each `.search-result` row has rounded corners, no divider, and 10px by 12px padding. A row under the pointer, under the keyboard, or marked active or selected takes the `ROW_ACTIVE` tint. Matches inside a row are wrapped in `mark`, which uses the accent ink colour with no background and inherits the weight, so the match stands out without changing the text width. `responsiveRules` folds the field in two steps. Under 1100px the label is hidden and the field narrows to its magnifier. Under 900px the field becomes a plain 36px icon button with a transparent background and no key hint, and the dialog's top margin shrinks to 10px. A `prefers-reduced-motion: reduce` query removes the dialog's entry animation. `sheet` concatenates the four groups in the order field, dialog, results, responsive.

The shell places the field in the top bar and gives it no styling of its own. The dialog is opened and closed by the search script, which is not part of this module.

## Negative Logic (Prohibited Paths)

- Never give the field or its key hint a border; the pill reads through its fill alone.
- Never mark a match with bold weight or a background; the match is the accent ink only.
- Never keep the entry animation under `prefers-reduced-motion: reduce`.
- Never give result rows a divider; the rows are separated by their rounded tint only.

## Grill Log

- **Q:** Why keep the search UI in its own module instead of inside Shell?
  **A:** Shell stays the frame of the page: bar, columns, and transitions. The field and dialog have their own states, folding steps, and motion, so they read apart in their own sheet. _Rejected:_ keeping the field and dialog rules inside `Shell.barRules` and `Shell.motionRules`.
- **Q:** Why does the field have no border?
  **A:** A hard outline and boxed keys read heavy in the bar next to the section links. A soft wash fill keeps the pill light in both themes. _Rejected:_ an outlined field with boxed key caps.
- **Q:** Why mark matches in accent ink instead of bold?
  **A:** Bold changes glyph widths, so each keystroke would shift the text of every row. Accent ink marks the match with the text metrics unchanged. _Rejected:_ bold matches on a neutral colour.
- **Q:** Why fold in two steps, first the label and then the whole field?
  **A:** The section links need the width first, so the label goes at 1100px and the field becomes an icon at 900px before the bar has to wrap. _Rejected:_ wrapping the field onto a second row.
- **Q:** Why turn the dialog's entry animation off instead of shortening it?
  **A:** A reduced-motion reader should see the dialog at once. _Rejected:_ a shorter fade under the same preference.

## Referenced by

[[src/website/_MOC]]
[[src/website/Theme/Shell]]
[[src/website/Styles]]
