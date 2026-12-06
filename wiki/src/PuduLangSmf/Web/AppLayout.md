---
type: module
path: "@root/src/PuduLangSmf/Web/AppLayout.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.AppLayout]
---

# PuduLangSmf.Web.AppLayout

## Purpose

reusable application layout shell following the Layout.pudu composition pattern

## Interface

### Signatures

```pudu
export type NavItem
export type AppShell
export fn shell(appName: Str, brandHref: Str, nav: Array[NavItem], footerText: Str) -> AppShell
export fn validateShell(cfg: &AppShell) -> Validation.ValidationResult
export fn banner(variant: Str, label: Str, title: Str, lead: Str, extra: Array[H.Node]) -> H.Node
export fn page(
export fn workspace(
```

## Algorithm

Implements `PuduLangSmf.Web.AppLayout` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.AppLayout` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.AppLayout` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
