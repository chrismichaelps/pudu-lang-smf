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

The page frame: the sticky top bar with brand, section links, and tools; the sidebar as sliding panels; the contents rail; the progress bar; and page transitions. The search field and its dialog are styled by [[src/website/Theme/Search]].

## Interface

### Signatures

```pudu
const SECTION_PATH: Str
const GROUP_PATH: Str
const SECTION: Str
const GROUP: Str
const PANEL: Str
const CHEVRON: Str
const BACK: Str
fn barRules() -> Array[S.Statement]
fn columnRules() -> Array[S.Statement]
fn navRules() -> Array[S.Statement]
fn motionRules() -> Array[S.Statement]
fn responsiveRules() -> Array[S.Statement]
export fn sheet() -> Array[S.Statement]
```

## Algorithm

`barRules` sets the base document rules, focus outline, and the sticky `.smf-bar` header, whose height is `--bar-height` (64px on desktop). The bar's background is `var(--banner)` with a transparent bottom border and no backdrop blur, on every page. Its brand name, section links, and tools use `--banner-ink`, with inactive section links in `--banner-lead`, and hover is `--banner-hover`. Its left side holds the brand logo, the site name, and a version chip. Its section links are text links, in the order Overview, Guide, Reference, API, Releases, and Donate, and the active link is a `--banner-active` pill in `--banner-ink`. The header partial renders no icon in its links. Error pages are reached through Reference > Error Encyclopedia and the footer, not the top bar. At the far end of the bar sit the search field, which Shell places but [[src/website/Theme/Search]] styles, the theme toggle, and the menu toggle last. `columnRules` lays out the three-column page and the sidebar's link styles; both the sidebar and the contents rail stick below the bar. `navRules` holds the sidebar's sliding navigation. `motionRules` defines the progress bar keyframes and the view-transition fades. `responsiveRules` holds the breakpoint overrides: the contents rail is removed under 1240px, and under 900px the bar height becomes 104px. Under 900px the section links drop to a horizontally scrolling second row whose top border is `--banner-hover`, the brand stays left, and search, theme, and menu stay at the right end. `sheet` concatenates the five groups in that order.

The sidebar is a server-rendered table of contents that the page shows as sliding panels. Its selectors are built from `SECTION_PATH` and `GROUP_PATH`. The root view shows the open bar link's section headings, with group rows that carry a chevron from `CHEVRON`. When one group is expanded, `:has()` matches the `PANEL` selector, which hides the root rows and shows that group as a panel with a back row from `BACK`. A page with no expanded top-level group falls back to the Guide tree, the second top-level item. The slide itself is the `smf-nav-forward` or `smf-nav-back` class that `Scripts` sets on the navigation, which plays the matching keyframes. Under `prefers-reduced-motion` both slides are removed.

## Negative Logic (Prohibited Paths)

- Never assign a `view-transition-name` outside `.main` and `.affix`.
- Never style a panel without the `:has()` gate; the root view and the panel must not show at once.

## Grill Log

- **Q:** Why a horizontal top bar instead of a vertical rail?
  **A:** The top bar gives the site its own identity instead of a rail layout borrowed from elsewhere. The brand, the section links, and the tools read in one line across the full width, and the menu sits at the end of the header by the usual convention. _Rejected:_ a vertical rail on the left, which took a column of width from the page and kept the header hidden.
- **Q:** Why sliding panels in the sidebar instead of a collapsing tree?
  **A:** A panel shows one group at a time with a clear way back, which reads better in a narrow column than expanding every group in place. _Rejected:_ an accordion tree that stays open in place.
- **Q:** Why select the panel state with `:has()` instead of a script-only class?
  **A:** The state follows the expanded row in the markup, so the layout stays correct if the script is not yet loaded. _Rejected:_ toggling the root view's visibility from script.
- **Q:** Why tint the bar everywhere?
  **A:** One brand band ties every page to the landing banner; content below stays on the plain page background for reading. _Resolved._

## Referenced by

[[src/website/_MOC]]
