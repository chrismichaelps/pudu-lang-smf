---
type: module
path: "@root/website/Theme/Shell.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Theme.Shell]
---

# Theme.Shell

## Purpose

The page frame: the vertical rail, the sidebar as sliding panels, the contents rail, the progress bar, the search dialog, and page transitions.

## Interface

### Signatures

```pudu
const ICON_HEAD: Str
const ICON_TAIL: Str
const SECTION_PATH: Str
const GROUP_PATH: Str
const SECTION: Str
const GROUP: Str
const PANEL: Str
const CHEVRON: Str
const BACK: Str
const ICONS: Array[Str]
fn iconRules() -> Array[S.Statement]
fn railRules() -> Array[S.Statement]
fn columnRules() -> Array[S.Statement]
fn navRules() -> Array[S.Statement]
fn motionRules() -> Array[S.Statement]
fn responsiveRules() -> Array[S.Statement]
export fn sheet() -> Array[S.Statement]
```

## Algorithm

`iconRules` sets one mask image per rail position from `ICONS`, using the `ICON_HEAD` and `ICON_TAIL` wrappers. There are six icons in navbar order: overview, guide, reference, API, donate, and source. `railRules` fixes the vertical rail on the left, `columnRules` lays out the three-column page and the sidebar's link styles, and `navRules` holds the sidebar's sliding navigation. `motionRules` defines the progress bar keyframes, the view-transition fades, and the search dialog. `responsiveRules` holds the breakpoint overrides. `sheet` concatenates the six groups in that order.

The sidebar is a server-rendered table of contents that the page shows as sliding panels. Its selectors are built from `SECTION_PATH` and `GROUP_PATH`. The root view shows the open rail entry's section headings, with group rows that carry a chevron from `CHEVRON`. When one group is expanded, `:has()` matches the `PANEL` selector, which hides the root rows and shows that group as a panel with a back row from `BACK`. A page with no expanded top-level group falls back to the Guide tree, the second top-level item. The slide itself is the `smf-nav-forward` or `smf-nav-back` class that `Scripts` sets on the navigation, which plays the matching keyframes. Under `prefers-reduced-motion` both slides are removed.

## Negative Logic (Prohibited Paths)

- Never add a rail item without a matching `ICONS` entry; the icon rule is indexed by position.
- Never assign a `view-transition-name` outside `.main` and `.affix`.
- Never style a panel without the `:has()` gate; the root view and the panel must not show at once.

## Grill Log

- **Q:** Why a vertical rail instead of a top header?
  **A:** The site header is hidden, which gives the three columns the full width. _Rejected:_ a horizontal top navigation bar.
- **Q:** Why sliding panels in the sidebar instead of a collapsing tree?
  **A:** A panel shows one group at a time with a clear way back, which reads better in a narrow column than expanding every group in place. _Rejected:_ an accordion tree that stays open in place.
- **Q:** Why select the panel state with `:has()` instead of a script-only class?
  **A:** The state follows the expanded row in the markup, so the layout stays correct if the script is not yet loaded. _Rejected:_ toggling the root view's visibility from script.

## Referenced by

[[src/website/_MOC]]
