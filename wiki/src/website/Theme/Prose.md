---
type: module
path: "@root/website/Theme/Prose.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Theme.Prose]
---

# Theme.Prose

## Purpose

The page hero with its edit pencil and shortened breadcrumb, reading type, code, tables, alerts, the PayPal donate button, the pager, and the four-column footer.

## Interface

### Signatures

```pudu
fn heroRules() -> Array[S.Statement]
fn typeRules() -> Array[S.Statement]
fn blockRules() -> Array[S.Statement]
fn endRules() -> Array[S.Statement]
export fn sheet() -> Array[S.Statement]
```

## Algorithm

`sheet` concatenates four groups in order. `heroRules` sets the main padding, the content width, and the `.smf-hero` grid with a fixed art column, where `Banners` places each drawing through `background-image` on `.smf-hero-art`. The hero is filled with `var(--banner)`; its title is `--banner-ink`; the lead, breadcrumb links, separators, and edit button are `--banner-lead`; the current breadcrumb item and hovered links are `--banner-ink`; and the edit button's hover wash is `--banner-hover`. Each page keeps its own mascot drawing on the right, placed by `Banners`. The hero's edit pencil sits in the top-right corner as a 36 pixel round button, and the home page has no page hero, since its layout is `Theme.Home`. The breadcrumb hides its first two items and its last item, and puts a chevron before each item from the fourth onward. `typeRules` sets reading text, and it styles a link to `https://paypal.me/` as a navy pill button that lifts on hover. `blockRules` covers code, tables, and alerts. The alert colours are leaf for tip, brand for note and important, fur for warning, and ember for caution. `endRules` covers the pager and the footer, which is four columns that fold to two at 900 pixels. Below the columns, the legal line (`.smf-footer-legal`) is a paragraph with a 32 pixel top margin, left aligned at every width. The footer's Reference column links Release notes (`/releases/`) and Versioning, and its API reference link points at `reference/api.html`. Pages without an on-this-page column (the release notes and other pages with no affix) widen `.main > *` by the affix width, so their content starts at the same left edge as the other pages. Under 560 pixels the hero drops to one column and hides its drawing. No rule in this module targets the home page; its hero rules were removed with the landing layout. The footer copyright sits in `span.smf-copy`, and its year is updated in the browser by the site script.

## Negative Logic (Prohibited Paths)

- Never set a reading width other than `var(--content-width)` on `.main > *`, except the widened form for pages without an affix.
- Never override the hero grid per page; a page's drawing comes from `Banners` alone.
- Never style the donate button outside its PayPal link selector; the button is the link, not a separate component.

## Grill Log

- **Q:** Why fix the hero's art column instead of letting it grow with the page?
  **A:** A fixed column keeps every banner the same size across pages. _Rejected:_ a fluid art width set per page.
- **Q:** Why style the donate button from the link instead of a template?
  **A:** The style keys on the PayPal link's address, so the donate page needs no template change beyond its link. _Rejected:_ a dedicated donate template partial.
- **Q:** Why four footer columns?
  **A:** The footer has four headed columns, Learn, Reference, Community, and Support, which fit the content width in one row. _Rejected:_ a single stacked list.

## Referenced by

[[src/website/_MOC]]
[[src/website/Theme/Api]]
