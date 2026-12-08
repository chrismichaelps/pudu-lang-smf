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
> A disabled field reports no errors, and its failures do not count toward `isValid` or the `errors` list, so it never blocks submission. Its rules still run, and its failures count again as soon as the field is enabled. Readonly and hidden fields still count toward validity.

## Resetting the form

`SignalForm.reset` sets the model back to the value it had when the form was created. It clears the touched and dirty sets, the async and server failures, and the submitted flag, and it discards any async check still in flight:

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

## Async checks and submission

Rules that need a server, such as checking whether a name is taken, go in an async validator from `PuduLangValidator.Async`. Run it with `FormFlow.checkAsync`, which lives in the `PuduLangSmf.Forms.FormFlow` module:

```pudu
import PuduLangSmf.Forms.FormFlow as FormFlow
import PuduLangValidator.Async as Async
import PuduLangValidator.Result as Validation

async fn nameFree(_root: Profile, name: Str) -> Bool { name != "pudu" }

fn remote() -> Async.AsyncValidator[Profile] {
  Async.add(Async.create(), Async.mustAsync("name", |p: Profile| p.name, nameFree, "Name is taken.", "Taken"))
}

let applied = FormFlow.checkAsync(&form, &remote()).await // true when the failures were applied
let checking = SignalForm.pending(&form)                  // false once the check has landed
```

While a check runs, `SignalForm.pending` is `true`. The check's failures are applied only if no edit and no newer check started in the meantime. An edit discards the result, so a slow answer about an old value never overwrites a newer one.

`FormFlow.submit` sends the model through an action that returns `Ok(())` or an `Err` listing the failures the server found:

```pudu
fn register(p: Profile) -> Result[(), Array[Validation.Failure]] {
  if p.name == "pudu" {
    Err([FormFlow.serverFailure("name", "Already registered.")])
  } else {
    Ok(())
  }
}

match FormFlow.submit(&form, register) {
  case FormFlow.Accepted => showDone()
  case FormFlow.Invalid(messages) => showSummary(messages)
  case FormFlow.Rejected(messages) => showSummary(messages)
  case FormFlow.Busy => retryLater()
}
```

`submit` returns one of four outcomes:

| Outcome | Meaning |
| --- | --- |
| `Accepted` | The form was valid and the action returned `Ok`. |
| `Invalid(messages)` | The form had failures, so the action did not run. The messages are `"property: message"` strings. |
| `Rejected(messages)` | The action returned `Err`. Its failures are now on their fields, and the messages list the form's errors. |
| `Busy` | A check was pending or another submit was running. The action did not run, and the caller decides whether to retry. |

Every attempt marks the form submitted, so views can show failures on fields the user never touched. Server failures from an earlier attempt are cleared before the action runs. A server failure stays on its field until that field is edited or the form is reset.

## Common mistakes

- **Showing errors before the user has interacted.** Validity is true or false from the start, so a field with no input is already invalid. Gate error display on `touched`, not on validity alone.
- **Forgetting the property name.** `Rule.ruleFor` takes a string that must match the name you pass to `SignalForm.field`. A mismatch means the field never reports errors.
- **Editing the model signal directly.** A direct write to the model bypasses dirty tracking. Use `SignalForm.updateField` for user edits.
- **Expecting a disabled field to still block submission.** A disabled field reports no errors and does not count toward `isValid`. Enable the field again to restore its failures.
- **Expecting reset to clear layout flags.** `reset` clears edit state only. Call `setDisabled`, `setReadonly`, or `setHidden` again if you need different interaction state.
- **Calling the action directly instead of through `submit`.** Only `FormFlow.submit` marks the form submitted, refuses while busy, and applies the server failures it returns.

## Next steps

- [State attributes and derives](attributes.md): annotating form models with `@state_key` and `@redact`.
- [SignalStore and Entities](store.md): holding a form model in a store.
- [Signals](signals.md): the writable signals the form is built on.
- [Testing](testing.md): asserting validity and field state in a test suite.
