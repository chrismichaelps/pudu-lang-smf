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
export fn createWith[T](rt: &Epoch.Runtime, initial: T, equal: fn(&T, &T) -> Bool) -> WritableSignal[T]
export fn version[T](sig: &WritableSignal[T]) -> Int
export fn peek[T](sig: &WritableSignal[T]) -> T
export fn get[T](sig: &WritableSignal[T]) -> T
export fn set[T](sig: &WritableSignal[T], next: T) -> ()
export fn update[T](sig: &WritableSignal[T], transform: fn(T) -> T) -> ()
export fn asReadonly[T](sig: &WritableSignal[T]) -> Signal[T]
export fn read[T](sig: &Signal[T]) -> T
export fn peekSignal[T](sig: &Signal[T]) -> T
export fn signalVersion[T](sig: &Signal[T]) -> Int
```

## Algorithm

Implements `PuduLangSmf.Signals.Signal` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Signals.Signal` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Signals.Signal` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Signals/_MOC]]
