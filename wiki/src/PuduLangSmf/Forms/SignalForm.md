---
type: module
path: "@root/src/PuduLangSmf/Forms/SignalForm.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Forms.SignalForm]
---

# PuduLangSmf.Forms.SignalForm

## Purpose

schema-driven reactive SignalForms backed by PuduLangValidator

## Interface

### Signatures

```pudu
export type FieldState
export type SignalForm[T]
export fn create[T](model: Signal.WritableSignal[T], validator: Validator.Validator[T]) -> SignalForm[T]
export fn updateField[T](form: &SignalForm[T], property: Str, transform: Transform[T]) -> ()
export fn markTouched[T](form: &SignalForm[T], property: Str) -> ()
export fn setDisabled[T](form: &SignalForm[T], property: Str, flag: Bool) -> ()
export fn setReadonly[T](form: &SignalForm[T], property: Str, flag: Bool) -> ()
export fn setHidden[T](form: &SignalForm[T], property: Str, flag: Bool) -> ()
export fn reset[T](form: &SignalForm[T]) -> ()
export fn field[T](form: &SignalForm[T], property: Str) -> FieldState
export fn isValid[T](form: &SignalForm[T]) -> Bool
export fn errors[T](form: &SignalForm[T]) -> Array[Str]
```

## Algorithm

Implements `PuduLangSmf.Forms.SignalForm` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Forms.SignalForm` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Forms.SignalForm` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Referenced by

[[src/PuduLangSmf/Forms/_MOC]]

