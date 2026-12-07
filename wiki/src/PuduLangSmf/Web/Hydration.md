---
type: module
path: "@root/src/PuduLangSmf/Web/Hydration.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.Hydration]
---

# PuduLangSmf.Web.Hydration

## Purpose

SSR-to-client JSON signal hydration and reactive DOM bindings

## Interface

### Signatures

```pudu
export type SignalEntry
export fn entry(name: Str, kind: Str, sig: Signal.Signal[Str]) -> SignalEntry
export fn fromPairs(rt: &Epoch.Runtime, kind: Str, pairs: &Array[(Str, Str)]) -> Array[SignalEntry]
export fn encodeSnapshot(rt: &Epoch.Runtime, entries: &Array[SignalEntry]) -> Str
export fn stateScript(rt: &Epoch.Runtime, entries: &Array[SignalEntry]) -> H.Node
export fn bindText(node: H.Node, signalName: Str) -> H.Node
export fn bindValue(node: H.Node, signalName: Str) -> H.Node
export fn bindAction(node: H.Node, actionName: Str) -> H.Node
```

## Algorithm

Implements `PuduLangSmf.Web.Hydration` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Hydration` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Hydration` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Is `bindAction` live in the browser?
  **A:** Yes. The bridge delegates clicks on `data-smf-action` to handlers registered with `window.__smf.onAction` and emits `smf:action`. _Rejected:_ removing `bindAction`.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
