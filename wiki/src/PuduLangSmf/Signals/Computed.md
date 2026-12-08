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

`busy` is a `Sync.AtomicInt` field on `Computed`, not part of the memoized `Cache`. `peek` stores 1 in it before a derive and creates a private `DeriveScope` over the same flag. `DeriveScope` implements `Drop`, which stores 0 when the scope ends, whether the derive returns normally or a panic unwinds through it. A read that finds `busy` at 1 raises `SMF0100` (`ComputedCycle`) through `Fault.raise`, with the detail `computed #<id>` naming the computed, so a derive that reads its own computed fails on every read. A read after the owning injector was destroyed raises `SMF0102` (`ComputedDisposed`). A derive that panicked leaves `busy` at 0, and the next read proceeds normally instead of reporting a false cycle.

Before a recompute, `peek` reads the runtime epoch. After the derive returns, each producer's version is stamped through `stampFrom`: signal versions are epochs, so a version newer than the start epoch was written while the derive ran, possibly after the derive read the old value; such a dependency is stamped `UNSEEN` (-1), which never matches a real version, so the next validation recomputes. The cache's `lastCleanEpoch` is the start epoch, so the epoch fast path never skips a write that landed during the derive.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.
- Never set `busy` to 1 outside `peek`; the scope that clears it is created in the same call.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Signals.Computed` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Signals.Computed` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Can a panicking derive leave the computed reporting a false cycle?
  **A:** No. `DeriveScope` implements `Drop`, and `Drop` runs while a panic unwinds, so `busy` returns to 0 and the computed reads normally again. A true cycle, where a derive reads its own computed, still panics on every read, because the flag stays at 1 for the whole derive. The clearing happens in `Drop` and not after the derive returns, since a panic skips code after the call. _Rejected:_ clearing the flag after the derive returns, which a panic never reaches.
- **Q:** Does `Drop` really run when a derive panics?
  **A:** Yes. A probe confirmed it, with a control run that checks the same scenario. The flag is cleared by that guard alone, so no other path has to remember to reset it.
- **Q:** Why is `busy` a field of `Computed` instead of part of `Cache[T]`?
  **A:** The flag is a plain atomic integer and is not part of the memoized value, so it has no reason to carry `T`. Keeping it on `Computed` lets `DeriveScope` hold only the flag, with no type parameter.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.
- **Q:** Why stamp dependencies against the epoch taken before the derive?
  **A:** Stamps read after the derive returned would record a write that landed mid-derive as already seen, and the stale value would be served as clean until some other write happened. A background resource load resolving while a view rendered showed exactly this. Comparing against the start epoch marks such dependencies unseen at no extra cost. _Rejected:_ holding a lock across the derive, which would serialize every read of every signal the derive touches.

## Referenced by

[[src/PuduLangSmf/Signals/_MOC]]
[[src/PuduLangSmf/Web/View]]

