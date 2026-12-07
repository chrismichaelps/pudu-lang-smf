---
type: module
path: "@root/src/PuduLangSmf/Core/Epoch.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Epoch]
---

# PuduLangSmf.Core.Epoch

## Purpose

isolated lock-free reactive runtime holding epoch, node IDs, and dependency capture stack

## Interface

### Signatures

```pudu
export type ProducerRef
export type Runtime
export fn create() -> Runtime
export fn current(rt: &Runtime) -> Int
export fn bump(rt: &Runtime) -> Int
export fn allocId(rt: &Runtime) -> Int
export fn identity(rt: &Runtime) -> Int
export fn recordRead(rt: &Runtime, producer: ProducerRef) -> ()
export fn capture[T](rt: &Runtime, action: Thunk[T]) -> (T, Array[ProducerRef])
export fn untracked[T](rt: &Runtime, action: Thunk[T]) -> T
```

## Algorithm

Implements `PuduLangSmf.Core.Epoch` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Core.Epoch` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Core.Epoch` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why are `bump` and `allocId` single atomic adds?
  **A:** Load-then-store let two concurrent writers stamp the same epoch and two producers share an ID. `Sync.atomicIntFetchAdd` makes each one step. _Rejected:_ guarding the counters with a mutex.
- **Q:** What happens to the capture stack when a derive panics?
  **A:** A panic aborts the task that owns the runtime, and the runtime's capture stack and any `computing` flag are only observed by that task, so no surviving reader sees a stale frame. Sharing one runtime's tracked evaluation across tasks is outside the contract. _Rejected:_ recovering from panics, which the language does not offer.
- **Q:** What is `identity` for?
  **A:** Keys for state shared across runtimes, such as a token's request hand-off, pair it with `allocId`. It is the handle number of the runtime's ID counter, distinct among live runtimes. _Rejected:_ a process-wide counter, which compile-time constants cannot open.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]] · [[src/PuduLangSmf/Signals/Computed]]
