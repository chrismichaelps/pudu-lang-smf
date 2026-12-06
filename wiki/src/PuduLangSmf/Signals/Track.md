---
type: module
path: "@root/src/PuduLangSmf/Signals/Track.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Signals.Track]
---

# PuduLangSmf.Signals.Track

## Purpose

O(N) keyed list reconciliation for minimal DOM and state updates

## Interface

### Signatures

```pudu
export type TrackDiff[T]
export fn diff[T](prev: &Array[T], next: &Array[T], keyOf: fn(&T) -> Str) -> TrackDiff[T]
```

## Algorithm

Implements `PuduLangSmf.Signals.Track` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Signals.Track` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Signals.Track` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Signals/_MOC]]
