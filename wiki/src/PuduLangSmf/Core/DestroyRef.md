---
type: module
path: "@root/src/PuduLangSmf/Core/DestroyRef.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.DestroyRef]
---

# PuduLangSmf.Core.DestroyRef

## Purpose

scoped lifecycle teardown registry for injectors, effects, and resources

## Interface

### Signatures

```pudu
export type DestroyRef
export fn create() -> DestroyRef
export fn onDestroy(ref: &DestroyRef, cleanup: fn() -> ()) -> ()
export fn destroy(ref: &DestroyRef) -> ()
export fn isDestroyed(ref: &DestroyRef) -> Bool
```

## Algorithm

Implements `PuduLangSmf.Core.DestroyRef` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Core.DestroyRef` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Core.DestroyRef` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]]
