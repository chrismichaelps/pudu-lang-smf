---
type: module
path: "@root/src/PuduLangSmf/Signals/Effect.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Signals.Effect]
---

# PuduLangSmf.Signals.Effect

## Purpose

reactive side-effect observer with cleanup hooks and DestroyRef teardown

## Interface

### Signatures

```pudu
export type EffectRef
export fn create(rt: &Epoch.Runtime, runner: fn(fn(fn() -> ()) -> ()) -> ()) -> EffectRef
export fn createIn(rt: &Epoch.Runtime, ref: &DestroyRef.DestroyRef, runner: fn(fn(fn() -> ()) -> ()) -> ()) -> EffectRef
export fn sync(eff: &EffectRef) -> Bool
export fn destroy(eff: &EffectRef) -> ()
export fn isDestroyed(eff: &EffectRef) -> Bool
export fn runCount(eff: &EffectRef) -> Int
```

## Algorithm

Implements `PuduLangSmf.Signals.Effect` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Signals.Effect` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Signals.Effect` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Signals/_MOC]]
