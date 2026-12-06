---
type: module
path: "@root/src/PuduLangSmf/Store/SignalStore.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Store.SignalStore]
---

# PuduLangSmf.Store.SignalStore

## Purpose

composable signal-backed store with Mediator outcomes, structured logging, and time-travel

## Interface

### Signatures

```pudu
export type SignalStore[S]
export fn create[S](rt: &Epoch.Runtime, name: Str, initial: S) -> SignalStore[S]
export fn withLogger[S](store: &SignalStore[S], logger: Logger.Logger) -> SignalStore[S]
export fn state[S](store: &SignalStore[S]) -> S
export fn asReadonly[S](store: &SignalStore[S]) -> Signal.Signal[S]
export fn select[S, R](store: &SignalStore[S], project: fn(&S) -> R) -> Computed.Computed[R]
export fn patchState[S](store: &SignalStore[S], actionLabel: Str, updater: fn(S) -> S) -> ()
export fn dispatchOutcome[S, E](
export fn actionLog[S](store: &SignalStore[S]) -> Array[Str]
export fn undo[S](store: &SignalStore[S]) -> Bool
export fn redo[S](store: &SignalStore[S]) -> Bool
export fn historyDepth[S](store: &SignalStore[S]) -> Int
```

## Algorithm

Implements `PuduLangSmf.Store.SignalStore` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Store.SignalStore` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Store.SignalStore` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Store/_MOC]]
