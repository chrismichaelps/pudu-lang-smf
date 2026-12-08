---
type: module
path: "@root/website/Theme/Home.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Theme.Home]
---

# Theme.Home

## Purpose

The landing layout of the home page, used by `docs/index.md` through `_layout: landing`. The generator gives plain layouts no section navigation, contents rail, or breadcrumb, and adds the body class `layout-landing`. This module styles that frame and the sections inside it: a full-width tinted banner with the faded P mark, three principle columns, shelves of guide notes, and a row of link tiles to the project's two homes.

## Interface

### Signatures

```pudu
const LANDING: Str
const GITHUB_MARK: Str
const SHELF_WIDTH: Str
fn frameRules() -> Array[S.Statement]
fn bannerRules() -> Array[S.Statement]
fn pillarRules() -> Array[S.Statement]
fn shelfRules() -> Array[S.Statement]
fn linkRules() -> Array[S.Statement]
fn responsiveRules() -> Array[S.Statement]
export fn sheet() -> Array[S.Statement]
```

## Algorithm

`LANDING` is `.layout-landing`, and every frame rule is scoped under it, so no guide page receives these rules. `frameRules` makes the page one column and hides the page hero, the date line, and the pager. The content children take `SHELF_WIDTH` as their maximum width, centred, with 24 pixels of inline padding, except the banner, which runs the full width.

`bannerRules` styles the banner as a grid with its content centred, at least 300 pixels tall, with a 56 pixel title in `--banner-ink` and a 20 pixel light lead with a 16 pixel top margin (`16px 0 0`). The title reads "Pudu State Management" and the lead reads "Signals, injectors, and server rendering in one foundation for Pudu applications". The banner has no button; it is a title card only. `.smf-home-mark` is absolutely placed at the right of the banner at 150 percent of its height, filled with `--banner-mark`, and masked by `banners.css` (see `Banners.markRule`); it ignores the pointer.

`pillarRules` lays the principle columns out as three equal columns with a 40 pixel gap, each with a heading and two short paragraphs. The three columns are Signal graph, Service layers, and Safe rendering. `shelfRules` styles each shelf: a heading row with a `View all` link on the right, and a wrapping grid of `auto-fill` columns at least 280 pixels wide. On a full-width shelf of 1080 pixels that gives three cards per row in two rows. Both shelves, Featured guides and Guides, use only one card kind: a note card (`.smf-home-note`), a bordered box with the guide's title over a one-line summary, with no picture. Its border and background change on hover.

`linkRules` styles the row of link tiles above the footer. `.smf-home-links` is a centred flex row with a 96 pixel gap and 24 pixels of top padding. Each tile (`.smf-home-link`) stacks a 64 pixel icon (`.smf-home-link-icon`, rounded 14 pixels), a 20 pixel title, and a 16 pixel summary, all centred. There are two tiles. The Pudu language website uses the full-colour P mark and links to `https://www.pudu-lang.org/`. The GitHub repository tile (`.smf-home-link-icon.is-github`) is a `--primary-contrast` square whose icon is an empty span. Its `::before` paints the GitHub mark through `GITHUB_MARK`, a data-URI SVG used as a mask, in `--page-background`, so the tile inverts with the theme. Inline SVG is not used because the page generator escapes it inside markdown.

`responsiveRules` holds three media queries. Under 900 pixels the principle columns stack into one and the mark moves further right. Under 600 pixels the title drops to 40 pixels, the lead to 18, and the banner's minimum height to 260. Under `prefers-reduced-motion: reduce` the only rule removes the link tiles' hover lift (`transform` on `.smf-home-link-icon`); the note cards keep their border and background transitions. `sheet` concatenates the six groups in the order frame, banner, pillars, shelves, links, responsive.

## Negative Logic (Prohibited Paths)

- Never leave a landing rule outside `LANDING` or the `.content` scope; guide pages must keep the section navigation and the page hero.
- Never restore a hero or a date line on the landing page; the frame rules hide them, and the banner is the page's only title area.
- Never use a fixed height for the banner's mark; it is sized in percent so it scales with the banner.
- Never paint the mark in a colour other than `--banner-mark`; the watermark tone comes from the token pair only.
- Never add rules that depend on the card's title text; cards are styled by their structure only.
- Never give a note card a picture or a 3:2 image; `.smf-home-note` carries text only.
- Never paint the GitHub tile outside `--primary-contrast` and `--page-background`; those two tokens are what invert it with the theme.

## Grill Log

- **Q:** Why a separate module rather than extending `Theme.Cards`?
  **A:** The landing frame overrides shell rules such as the content width and the hidden hero. Those overrides must stay out of guide pages, so they live in a module that every rule scopes under `.layout-landing`. _Rejected:_ adding the landing sections to `Theme.Cards`, where the frame overrides would sit beside guide page rules. _Resolved._
- **Q:** Why no call-to-action button?
  **A:** The banner stays a title card; the shelves are the way in. _Rejected:_ a button in the banner linking to Essentials, which sent readers down one path before they had seen the guides they could pick from. _Resolved._
- **Q:** Why link tiles for the Pudu website and GitHub, and only on the landing page?
  **A:** The project has two homes, the language site and the source repository, and the landing page is the one place a visitor arrives without a destination in mind. The top bar carries no repository icon, so the tiles are the only place those links appear on the home page. _Rejected:_ a repository icon in the top bar, which competed with the section links on every page. _Resolved._
- **Q:** Why is the index banner drawing no longer generated?
  **A:** The home page's banner is now the landing layout with the vector mark, so a generated drawing would be unused. Removing it keeps `Art.Pages` free of an index entry. _Rejected:_ keeping the generated index drawing alongside the landing banner. _Resolved._

## Referenced by

[[src/website/_MOC]]
[[src/website/Styles]]
