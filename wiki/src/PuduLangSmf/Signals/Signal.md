---
type: module
path: "@root/src/PuduLangSmf/Signals/Signal.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Signals.Signal]
---

# PuduLangSmf.Signals.Signal

## Purpose

generic typed WritableSignal[T] and read-only Signal[T] primitives

## Interface

### Signatures

```pudu
export type Signal[T]
export type WritableSignal[T]
export fn create[T](rt: &Epoch.Runtime, initial: T) -> WritableSignal[T]
export fn createWith[T](rt: &Epoch.Runtime, initial: T, equal: Equality[T]) -> WritableSignal[T]
export fn version[T](sig: &WritableSignal[T]) -> Int
export fn peek[T](sig: &WritableSignal[T]) -> T
export fn get[T](sig: &WritableSignal[T]) -> T
export fn set[T](sig: &WritableSignal[T], next: T) -> ()
export fn update[T](sig: &WritableSignal[T], transform: Transform[T]) -> ()
export fn asReadonly[T](sig: &WritableSignal[T]) -> Signal[T]
export fn read[T](sig: &Signal[T]) -> T
export fn peekSignal[T](sig: &Signal[T]) -> T
export fn signalVersion[T](sig: &Signal[T]) -> Int
```

## Algorithm

Implements `PuduLangSmf.Signals.Signal` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies. Writes are serialized per signal by `lock`. A read after the owning injector was destroyed raises `SMF0101` (`SignalDisposed`) through `Fault.raise`.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Signals.Signal` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Signals.Signal` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why does every write take the signal's lock?
  **A:** `update` read the value and wrote the transform result as two steps, so concurrent writers lost updates (eight tasks of 200 increments ended below 1600). `set` and `update` now compare and write under a per-signal `Sync.Mutex`; `update`'s transform runs under the lock and must not write the same signal. _Rejected:_ a runtime-wide lock, which serializes unrelated signals.
- **Q:** Which operations are safe from any task?
  **A:** Writes (`set`, `update`) and plain reads (`peek`). Dependency-tracked evaluation (`Computed`, `Effect`) uses the runtime's capture stack and stays confined to the task that owns the runtime, matching one runtime per environment or request. _Rejected:_ per-task capture stacks, which the runtime cannot identify.
- **Q:** Why do `set` and `update` announce changes only after the lock is released?
  **A:** The effect schedule runs effects, and an effect may read this signal. Running it while the lock is held would block that read and deadlock. `announce` calls `Schedule.changed` once `withLock` returns. An equal write returns `false`, so it does not announce and does not run any effect. _Rejected:_ announcing inside `writeLocked`, which holds the lock across effect execution.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Related

- [[src/PuduLangSmf/Core/Schedule]] — `changed` runs the effects after a value-changing write.

## Referenced by

[[src/PuduLangSmf/Signals/_MOC]]
[[src/PuduLangSmf/Core/Schedule]]
[[src/PuduLangSmf/App/PendingTasks]]
[[src/PuduLangSmf/Forms/FormFlow]]
