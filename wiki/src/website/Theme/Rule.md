---
type: module
path: "@root/website/Theme/Rule.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Theme.Rule]
---

# Theme.Rule

## Purpose

One stylesheet rule built from a selector string and its declarations, shared by every theme module.

## Interface

### Signatures

```pudu
export fn rule(selector: Str, decls: Array[(Str, Str)]) -> S.Statement
```

## Algorithm

`rule` parses the selector with `Sel.sel` and maps each `(property, value)` pair to a `Std.Web.Style` declaration in order. Theme modules write rules as plain string pairs, so each declaration reads like the CSS it produces.

## Negative Logic (Prohibited Paths)

- Never build a theme rule with `S.rule` directly; every theme rule goes through this helper.
- Never reorder declarations inside one rule; later pairs of the same property are kept in their written order.

## Grill Log

- **Q:** Why a helper instead of calling `S.rule` and `S.decl` in each theme file?
  **A:** Plain string pairs keep the theme files short and reviewable against the CSS they produce. _Rejected:_ inline `S.decl` calls in each theme file.

## Referenced by

[[src/website/_MOC]]
