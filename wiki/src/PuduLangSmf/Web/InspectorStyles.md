---
type: module
path: "@root/src/PuduLangSmf/Web/InspectorStyles.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.InspectorStyles]
---

# PuduLangSmf.Web.InspectorStyles

## Purpose

DevTools inspector stylesheet built strictly via Std.Web.Style

## Interface

### Signatures

```pudu
export const STYLES: Str
export fn styleNode() -> H.Node
```

## Algorithm

Implements `PuduLangSmf.Web.InspectorStyles` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.InspectorStyles` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.InspectorStyles` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
