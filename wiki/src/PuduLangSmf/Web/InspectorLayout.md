---
type: module
path: "@root/src/PuduLangSmf/Web/InspectorLayout.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.InspectorLayout]
---

# PuduLangSmf.Web.InspectorLayout

## Purpose

HTML document layout for the SMF Reactive State & DI Inspector

## Interface

### Signatures

```pudu
export fn banner(label: Str, title: Str, lead: Str, extra: Array[H.Node]) -> H.Node
export fn page(title: Str, lead: Str, inj: &Injector.Injector, entries: &Array[Hydration.SignalEntry]) -> Html.Html
```

## Algorithm

Implements `PuduLangSmf.Web.InspectorLayout` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.InspectorLayout` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.InspectorLayout` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do attribute names come from the Limits constants?
  **A:** Attribute names are read from the Limits attribute constants so renderers and the browser bridge cannot drift.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
