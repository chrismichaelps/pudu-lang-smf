---
type: module
path: "@root/src/PuduLangSmf/Signals/Binding.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Signals.Binding]
---

# PuduLangSmf.Signals.Binding

## Purpose

reactive component inputs, outputs, and two-way model bindings

## Interface

### Signatures

```pudu
export type InputSignal[T]
export type OutputEmitter[T]
export type ModelSignal[T]
export fn input[T](rt: &Epoch.Runtime, name: Str, defaultValue: T) -> InputSignal[T]
export fn inputRequired[T](rt: &Epoch.Runtime, name: Str) -> InputSignal[T]
export fn bindInput[T](inp: &InputSignal[T], value: T) -> ()
export fn readInput[T](inp: &InputSignal[T]) -> Result[T, Str]
export fn output[T](name: Str) -> OutputEmitter[T]
export fn subscribe[T](emitter: &OutputEmitter[T], listener: CallbackOf[T]) -> ()
export fn subscribeIn[T](emitter: &OutputEmitter[T], ref: &DestroyRef.DestroyRef, listener: CallbackOf[T]) -> ()
export fn emit[T](emitter: &OutputEmitter[T], payload: T) -> ()
export fn model[T](rt: &Epoch.Runtime, name: Str, initial: T) -> ModelSignal[T]
export fn getModel[T](mod: &ModelSignal[T]) -> T
export fn setModel[T](mod: &ModelSignal[T], next: T) -> ()
export fn updateModel[T](mod: &ModelSignal[T], transform: Transform[T]) -> ()
export fn modelReadonly[T](mod: &ModelSignal[T]) -> Signal.Signal[T]
```

## Algorithm

Implements `PuduLangSmf.Signals.Binding` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies. `readInput` returns `Err` with `Fault.message(InputUnbound, "input '<name>'")`, which renders as `SMF0104`, when the input has no bound value.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Signals.Binding` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Signals.Binding` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Referenced by

[[src/PuduLangSmf/Signals/_MOC]]

