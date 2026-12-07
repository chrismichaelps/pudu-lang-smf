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
export fn select[S, R](store: &SignalStore[S], project: Projection[S, R]) -> Computed.Computed[R]
export fn patchState[S](store: &SignalStore[S], actionLabel: Str, updater: Transform[S]) -> ()
export fn dispatchOutcome[S, E](store: &SignalStore[S], actionLabel: Str, command: Projection[S, Messaging.Outcome[S, E]]) -> Messaging.Outcome[S, E]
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
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Related

- [[src/PuduLangSmf/Core/Callback]] — `Projection` and `Transform` aliases.
- [[src/PuduLangSmf]] — the facade's `store` returns this type.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Store/_MOC]]
[[src/PuduLangSmf]]
