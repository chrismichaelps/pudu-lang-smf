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
export fn advance[T](form: &SignalForm[T]) -> Int
export fn isCurrent[T](form: &SignalForm[T], stamp: Int) -> Bool
export fn pending[T](form: &SignalForm[T]) -> Bool
export fn wasSubmitted[T](form: &SignalForm[T]) -> Bool
export fn isSubmitting[T](form: &SignalForm[T]) -> Bool
```

## Algorithm

Implements `PuduLangSmf.Forms.SignalForm` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

Failures come from three sources: the synchronous validation result, which is a lazily recomputed `Computed` over the model; the async failures of the latest applied check; and the server failures of the latest submit. `field`, `isValid`, and `errors` read all three together and exclude any failure whose property, or a nested path under it, is in `disabledFields`. A disabled field therefore reports no errors and does not block validity.

`updateField` advances the generation, then drops the async and server failures that concern the edited property. A failure concerns a property when its name equals the property or starts with `prop.` or `prop[`. `reset` clears the async and server failures and the submitted flag, and advances the generation. `advance` starts a new generation, and `isCurrent` reports whether a stamp still matches the latest one, so a check started earlier is discarded when it lands. `pending` reports whether any check is in flight. `wasSubmitted` and `isSubmitting` report the submit state that `FormFlow.submit` sets.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Forms.SignalForm` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Forms.SignalForm` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.
- **Q:** Why must a disabled field stop counting toward validity rather than only being hidden in the view?
  **A:** A field the user cannot edit must not block submission, because the user has no way to fix it. Its rules still run, and its failures count again as soon as the field is enabled. _Rejected:_ making every rule accept the disabled state, which spreads a layout concern through each rule.
- **Q:** Why merge the synchronous, async, and server failures at read time instead of storing one combined list?
  **A:** Each source has its own lifetime. The synchronous result follows the model, an async result lasts until the next edit or check, and a server result lasts until its field is edited or the form is reset. Separate lists let each lifetime end on its own event, and the merge is one filter per read. _Rejected:_ one stored list that every write rewrites, which would make each writer aware of the other sources.

## Related

- [[src/PuduLangSmf/Forms/FormFlow]] — async checks, server failures, and submission built on this record.

## Referenced by

[[src/PuduLangSmf/Forms/_MOC]]
[[src/PuduLangSmf/Forms/FormFlow]]

