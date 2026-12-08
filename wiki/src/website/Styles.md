---
type: module
path: "@root/website/Styles.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Styles]
---

# Styles

## Purpose

Generates the site stylesheet from the theme modules, including `Theme.Api` and `Theme.Catalogue`, using Std.Web.Style.

## Interface

### Signatures

```pudu
const OUT: Str
fn main() -> Int
```

## Algorithm

`main` concatenates the statements from `Tokens.sheet`, `Shell.sheet`, `Search.sheet`, `Prose.sheet`, `Cards.sheet`, `Home.sheet`, `Api.sheet`, and `Catalogue.sheet`, in that order, into one sheet, renders it with a generated header, and writes `website/template/public/main.css`. It returns 0 on success; on a write failure it prints the error to stderr and returns 1.

## Negative Logic (Prohibited Paths)

- Never hand-edit `main.css`; it is regenerated on every build.
- Never add rules in this module; rules belong in the `Theme` modules.
- Never reorder the eight sheets; the cascade depends on tokens first, then the shell, search, prose, cards, the landing home layout, the reference API rules, and the catalogue rules last. Search follows the shell so its field rules win over the bar's base rules.

## Grill Log

- **Q:** Why concatenate the card rules last?
  **A:** The card grids and start panel override a few prose defaults, so they must come after the prose sheet. _Rejected:_ putting the cards inside the prose module.
- **Q:** Why generate the stylesheet instead of keeping a static file?
  **A:** Token names and selectors are defined once in the theme modules, so the stylesheet cannot drift from them. _Rejected:_ a static stylesheet kept in the template folder.

## Referenced by

[[src/website/_MOC]]
