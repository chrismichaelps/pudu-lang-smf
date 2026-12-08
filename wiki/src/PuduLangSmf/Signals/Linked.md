---
type: module
path: "@root/src/PuduLangSmf/Signals/Linked.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Signals.Linked]
---

# PuduLangSmf.Signals.Linked

## Purpose

writable derived LinkedSignal[S, T] that auto-resets when its source changes

## Interface

### Signatures

```pudu
export type Previous[S, T]
export type LinkedSignal[S, T]
export type Compute[S, T] = fn(S, Option[Previous[S, T]]) -> T
export fn create[S, T](rt: &Epoch.Runtime, source: Signal.Signal[S], compute: Compute[S, T]) -> LinkedSignal[S, T]
export fn createWith[S, T](rt: &Epoch.Runtime, source: Signal.Signal[S], compute: Compute[S, T], equal: Equality[T]) -> LinkedSignal[S, T]
export fn peek[S, T](linked: &LinkedSignal[S, T]) -> T
export fn version[S, T](linked: &LinkedSignal[S, T]) -> Int
export fn get[S, T](linked: &LinkedSignal[S, T]) -> T
export fn set[S, T](linked: &LinkedSignal[S, T], next: T) -> ()
export fn update[S, T](linked: &LinkedSignal[S, T], transform: Transform[T]) -> ()
export fn asReadonly[S, T](linked: &LinkedSignal[S, T]) -> Signal.Signal[T]
```

## Algorithm

Implements `PuduLangSmf.Signals.Linked` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies. A read or write after the owning injector was destroyed raises `SMF0103` (`LinkedDisposed`) through `Fault.raise`.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Signals.Linked` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Signals.Linked` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why does `set` announce a change?
  **A:** A linked signal is a writable signal, so a value-changing `set` must run the effects that read it, the same as `Signal.set`. `update` delegates to `set` and inherits the announcement. An equal result returns before the write and does not announce. _Rejected:_ a separate notification path for linked writes.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Related

- [[src/PuduLangSmf/Core/Schedule]] — `set` calls `changed` after a value-changing write.
- [[src/PuduLangSmf/Core/Callback]] — `Equality` and `Transform` aliases.
- [[src/PuduLangSmf]] — the facade's `linkedSignal` takes `Linked.Compute`.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Core/Schedule]]
[[src/PuduLangSmf/Signals/_MOC]]
[[src/PuduLangSmf]]
