---
type: module
path: "@root/src/PuduLangSmf/Signals/Computed.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Signals.Computed]
---

# PuduLangSmf.Signals.Computed

## Purpose

lazy memoized derived signals with automatic dependency tracking

## Interface

### Signatures

```pudu
export type Computed[T]
export fn create[T](rt: &Epoch.Runtime, derive: Thunk[T]) -> Computed[T]
export fn createWith[T](rt: &Epoch.Runtime, derive: Thunk[T], equal: Equality[T]) -> Computed[T]
export fn peek[T](comp: &Computed[T]) -> T
export fn version[T](comp: &Computed[T]) -> Int
export fn get[T](comp: &Computed[T]) -> T
export fn asSignal[T](comp: &Computed[T]) -> Signal.Signal[T]
```

## Algorithm

Implements `PuduLangSmf.Signals.Computed` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

Before a recompute, `peek` reads the runtime epoch. After the derive returns, each producer's version is stamped through `stampFrom`: signal versions are epochs, so a version newer than the start epoch was written while the derive ran, possibly after the derive read the old value; such a dependency is stamped `UNSEEN` (-1), which never matches a real version, so the next validation recomputes. The cache's `lastCleanEpoch` is the start epoch, so the epoch fast path never skips a write that landed during the derive.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Signals.Computed` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Signals.Computed` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Can a panicking derive leave the computed reporting a false cycle?
  **A:** Only for a runtime shared across tasks, which is outside the contract: a panic aborts the owning task, and tracked evaluation is task-confined. See [[src/PuduLangSmf/Core/Epoch]]. _Rejected:_ clearing the flag with a cleanup hook, which panics do not run in this layer.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.
- **Q:** Why stamp dependencies against the epoch taken before the derive?
  **A:** Stamps read after the derive returned would record a write that landed mid-derive as already seen, and the stale value would be served as clean until some other write happened. A background resource load resolving while a view rendered showed exactly this. Comparing against the start epoch marks such dependencies unseen at no extra cost. _Rejected:_ holding a lock across the derive, which would serialize every read of every signal the derive touches.

## Referenced by

[[src/PuduLangSmf/Signals/_MOC]]
[[src/PuduLangSmf/Web/View]]

