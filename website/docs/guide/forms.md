---
title: Signal Forms
description: Bind a form model to a writable signal, validate it with a PuduLangValidator schema, and read per-field validation and interaction state.
---

## What a signal form is

A form is a model, a set of rules that say which model values are valid, and a record of what the user has done to each field. `SignalForm` keeps all three in signals. The model lives in a writable signal, the rules are a `PuduLangValidator` schema, and the per-field state (touched, dirty, disabled, readonly, hidden) lives in sets of field names.

Because everything is a signal, validity and field state update reactively. A view that reads `SignalForm.field` re-renders when the user types, blurs a field, or when a rule result changes, without any manual wiring.

The form is gated behind the `signal-forms` feature. Enable it in `pudu.toml` before using `Smf.form`:

```toml
[unstable]
features = ["signal-forms"]
```

The module is `PuduLangSmf.Forms.SignalForm`. The facade creates a form with `Smf.form`.

## Modeling the form

Start with a record for the form value. Keep it plain data so that the validator can read each field:

```pudu
type Profile = { email: Str, name: Str }
```

Store the initial value in a writable signal. The form takes ownership of this signal as its model:

```pudu
import PuduLangSmf as Smf

let env = Smf.createEnvironment("signup", [])
let model = Smf.signal(&env, Profile{email: "", name: ""})
```

## Writing the rules

Rules come from `PuduLangValidator`. Each rule names a property, selects its value from the model, and applies a text check. Combine several checks on one property by nesting them, then collect the rules with `Security.schema`:

```pudu
import PuduLangSmf.Core.Security as Security
import PuduLangValidator.Rule as Rule
import PuduLangValidator.Rules.Text as TextRules

let rules = Security.schema([
    Rule.build(TextRules.emailAddress(TextRules.notEmpty(Rule.ruleFor("email", |p: Profile| p.email)))),
    Rule.build(TextRules.minimumLength(TextRules.notEmpty(Rule.ruleFor("name", |p: Profile| p.name)), 2))
  ])
```

`Security.schema` returns a `Validator[T]`, which is the type `Smf.form` expects. The property name in `Rule.ruleFor` is the key that `SignalForm.field` and `SignalForm.errors` report against.

## Creating the form

Pass the model signal and the validator to `Smf.form`:

```pudu
let form = Smf.form(model, rules)

let initialValid = SignalForm.isValid(&form)                 // false, both fields are empty
let emailInvalid = SignalForm.field(&form, "email").invalid  // true
```

Validation is computed when you read it, so you never call a validate function yourself. Each read reflects the current model.

## Updating fields

Change the model through `SignalForm.updateField`. It takes the field name and a pure transform from the model to the next model, and it marks that field dirty:

```pudu
SignalForm.updateField(&form, "email", |p: Profile| Profile{..p, email: "ada@pudu.org"})
SignalForm.updateField(&form, "name", |p: Profile| Profile{..p, name: "Ada"})

let valid = SignalForm.isValid(&form) // true
```

Each call rewrites the whole model through the transform, so use record update syntax to keep the other fields.

Record that a user has left a field with `SignalForm.markTouched`. Typically you call it from a blur handler, so that an error appears only after the user has finished with the field:

```pudu
SignalForm.markTouched(&form, "email")
```

Touched and dirty are separate. Touched means the user has visited the field. Dirty means the value has been changed since the form was created or reset.

## Reading field state

`SignalForm.field` returns a `FieldState` for one property. Use it in a view to decide what to render:

| Field | Type | Meaning |
| --- | --- | --- |
| `property` | `Str` | The field name this state describes. |
| `valid` | `Bool` | No validation errors for this field. |
| `invalid` | `Bool` | At least one validation error for this field. |
| `errors` | `Array[Str]` | The error messages for this field. |
| `touched` | `Bool` | The user has marked the field touched. |
| `dirty` | `Bool` | The field has been changed since creation or reset. |
| `disabled` | `Bool` | Edits are blocked. |
| `readonly` | `Bool` | Edits are blocked without marking the field dirty. |
| `hidden` | `Bool` | The field is hidden from the view. |

A typical pattern shows an error only after the field is touched:

```pudu
let email = SignalForm.field(&form, "email")

let showError = email.touched && email.invalid
```

The form-level queries are:

| Function | Returns |
| --- | --- |
| `SignalForm.isValid(&form)` | `true` when the whole model passes the schema. |
| `SignalForm.errors(&form)` | Every error as a `"property: message"` string. |
| `SignalForm.field(&form, property)` | The `FieldState` for one property. |

## Disabling, making readonly, and hiding fields

Three setters control interaction. Each takes a field name and a flag:

```pudu
SignalForm.setDisabled(&form, "email", true)
SignalForm.setReadonly(&form, "name", true)
SignalForm.setHidden(&form, "name", false)
```

A disabled or readonly field ignores `updateField`, so its model value does not change and it does not become dirty. The difference is in the view: a disabled field is typically greyed out, while a readonly field is shown as plain text. `setHidden` only records the flag. Your view decides what to do with it.

> [!NOTE]
> Validity is computed for the whole model. `SignalForm.isValid` and the `errors` list do not skip disabled, readonly, or hidden fields. If a field should not block submission while it is disabled, make the rule itself accept that state.

## Resetting the form

`SignalForm.reset` sets the model back to the value it had when the form was created, and clears the touched and dirty sets:

```pudu
SignalForm.reset(&form)
```

Reset does not change the disabled, readonly, or hidden sets. Those describe the form's layout and permissions, not the user's edits, so they stay as they were.

## A complete example

Putting the pieces together for a sign-up screen:

```pudu
let model = Smf.signal(&env, Profile{email: "", name: ""})
let rules = Security.schema([
    Rule.build(TextRules.emailAddress(TextRules.notEmpty(Rule.ruleFor("email", |p: Profile| p.email)))),
    Rule.build(TextRules.minimumLength(TextRules.notEmpty(Rule.ruleFor("name", |p: Profile| p.name)), 2))
  ])
let form = Smf.form(model, rules)

SignalForm.updateField(&form, "email", |p: Profile| Profile{..p, email: "ada@pudu.org"})
SignalForm.markTouched(&form, "email")

let emailState = SignalForm.field(&form, "email")  // valid, touched, dirty
let submittable = SignalForm.isValid(&form)        // false until the name passes
```

On submit, check `SignalForm.isValid` before reading the model. Read the model through `form.model` with `Signal.get`, and only send it when the check passes.

## Common mistakes

- **Showing errors before the user has interacted.** Validity is true or false from the start, so a field with no input is already invalid. Gate error display on `touched`, not on validity alone.
- **Forgetting the property name.** `Rule.ruleFor` takes a string that must match the name you pass to `SignalForm.field`. A mismatch means the field never reports errors.
- **Editing the model signal directly.** A direct write to the model bypasses dirty tracking. Use `SignalForm.updateField` for user edits.
- **Relying on disabled fields to skip validation.** Disabled fields still count toward `isValid`. Make the rule accept the state if that is the intent.
- **Expecting reset to clear layout flags.** `reset` clears edit state only. Call `setDisabled`, `setReadonly`, or `setHidden` again if you need different interaction state.

## Next steps

- [State attributes and derives](attributes.md): annotating form models with `@state_key` and `@redact`.
- [SignalStore and Entities](store.md): holding a form model in a store.
- [Signals](signals.md): the writable signals the form is built on.
- [Testing](testing.md): asserting validity and field state in a test suite.
