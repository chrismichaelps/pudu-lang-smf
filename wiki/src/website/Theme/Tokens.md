---
type: module
path: "@root/website/Theme/Tokens.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Theme.Tokens]
---

# Theme.Tokens

## Purpose

Colour, type, and size tokens for the light and dark themes. The brand palette is navy, brand blue, fur, leaf, and ember, with no pink.

## Interface

### Signatures

```pudu
const SHARED: Array[(Str, Str)]
const LIGHT: Array[(Str, Str)]
const DARK: Array[(Str, Str)]
const ALIASES: Array[(Str, Str)]
export fn sheet() -> Array[S.Statement]
```

## Algorithm

`:root` receives `SHARED` (fonts, the top bar height, column widths, the brand palette, and the gradients). `--bar-height` is 64px on desktop and becomes 104px under 900px, where the section links take a second row; it replaces the former `--rail-width` token and positions the sticky bar, the sidebar, and the contents rail. `:root` also receives the light contrast scale and `ALIASES`. The brand palette is `--navy` (#141c45), `--brand` (#4f6df0) with `--brand-deep` and `--brand-soft`, `--fur`, `--leaf`, and `--ember`. The `--hero-gradient` runs from navy to brand, and `--progress-gradient` runs from brand through a light blue to fur. The accent tokens `--accent-ink` and `--accent-line` are set in both scales: in light, ink is `--brand-deep` and line is `--brand`; in dark, ink is `#b4c3ff` and line is `#7f97ff`. `--link` and the code tokens follow the same pattern, and no token in either scale is pink. `LIGHT` adds the banner tokens `--banner` (#dbe4ff), `--banner-ink` (#1f2f8f), `--banner-lead` (#3d4a94), `--banner-hover` (rgb(31 47 143 / .08)), `--banner-active` (rgb(255 255 255 / .72)), and `--banner-mark` (rgb(51 70 184 / .12)). `DARK` adds `--banner` (#19214f), `--banner-ink` (#dbe4ff), `--banner-lead` (#b3c0ef), `--banner-hover` (rgb(219 228 255 / .1)), `--banner-active` (rgb(219 228 255 / .14)), and `--banner-mark` (rgb(159 178 255 / .1)). `--banner` is the brand band's fill, `--banner-ink` its headings and bar text, `--banner-lead` its secondary text, `--banner-hover` the hover wash on it, `--banner-active` the pill behind the current section link, and `--banner-mark` the faded P watermark. `Theme.Shell`, `Theme.Prose`, and `Theme.Home` read these six names. The dark contrast scale is applied under `:root[data-theme="dark"]` and under `:root[data-theme="auto"]` inside a `prefers-color-scheme: dark` media query. Both themes use the same variable names, so a dark page changes values only.

## Negative Logic (Prohibited Paths)

- Never define a token outside these four tables; the sheet has no other token source.
- Never point an alias at a literal colour; aliases reference the contrast scale or accent variables, except `transparent` and `none`.
- Never introduce a pink or magenta token; the brand palette is navy, brand blue, fur, leaf, and ember.

## Grill Log

- **Q:** Why hold the brand palette to five colours and no pink?
  **A:** The logo uses blue, fur, leaf, and ember with a navy field, and one fixed palette keeps the banners and the chrome the same colours. _Rejected:_ a pink accent for the overview and feature cards.
- **Q:** Why read one contrast scale from both ends for light and dark?
  **A:** The shared names keep every component rule theme-agnostic, and dark mode is a value swap. _Rejected:_ separate rule sets for each theme.

## Referenced by

[[src/website/_MOC]]
