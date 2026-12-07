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

## Algorithm

`create` runs the body once to capture its dependencies, then registers a check with `Core.Schedule.watch`. From then on, every value-changing signal write re-runs the check, which calls `sync` and re-executes the body when a recorded dependency version moved. `destroy` calls `Schedule.unwatch` before running the last cleanup, so a destroyed effect is never checked again. `sync` remains public for manual runs: a caller can check and re-run an effect without a write, as `TestBed.flush` does while the schedule is held.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Signals.Effect` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Signals.Effect` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Related

- [[src/PuduLangSmf/Core/Schedule]] — `create` registers the effect with `watch`; `destroy` removes it with `unwatch`.
- [[src/PuduLangSmf/Testing/TestBed]] — flushes tracked effects through `sync`.

## Referenced by

[[src/PuduLangSmf/Signals/_MOC]]
[[src/PuduLangSmf/Core/Schedule]]
[[src/PuduLangSmf/Testing/TestBed]]
