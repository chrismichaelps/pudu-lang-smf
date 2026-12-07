---
title: State Attributes & Derives
description: Annotate state records with compile-time attributes, then derive StateSnapshot to get visible, persisted, and redacted views of the state.
---

> [!TIP]
> Read [Signals](signals.md) first. The records annotated here are usually the values held in signals and stores, and the snapshot views describe those values.

## Why attributes exist

A state record usually holds more than the values you want to show or save. Some fields are secrets, some are caches, and some must be saved under a stable key that does not match the Pudu field name. Writing those rules by hand for every record means repeating the same logic, and it is easy to leak a token by forgetting one branch.

SMF handles this with field attributes from `PuduLangSmf.Core.Attributes`. You mark each field with the intent, and the `StateSnapshot` derive expands into plain Pudu code that applies those rules. The derive is evaluated at compile time, so there is no runtime reflection and no string lookup per field.

## Built-in attributes

The module declares these attributes:

| Attribute | Applies to | Meaning |
| --- | --- | --- |
| `@injectable("scope")` | Type | Records the intended injector scope: `"root"`, `"environment"`, or `"component"`. |
| `@state_key("name")` | Field | Renames the field in snapshots. |
| `@persist("storage.key")` | Field | Marks the field for persistence under the given storage key. |
| `@redact` | Field | Hides the value in snapshots, replacing it with `[redacted]`. |
| `@transient` | Field | Excludes the field from snapshots and persistence. |
| `@input_field("name")` | Field | Declares a record field as a component input property. |
| `@model_field("name")` | Field | Declares a record field as a two-way component model property. |

`@injectable` and the two component attributes are declarations of intent. The `StateSnapshot` derive does not read them, so placing them on a record does not change snapshot output. Use them to document the record's role.

## Choosing the right annotation

Each attribute answers one question about a field. Pick by the question you need answered, not by the name:

| Question | Annotation | Effect |
| --- | --- | --- |
| Should this value appear in a snapshot under a different name? | `@state_key("name")` | Snapshot key changes. Persistence is not affected. |
| Should this value be saved, and under what key? | `@persist("key")` | Included in `persistedFields()` under the key. |
| Must this value never be rendered? | `@redact` | Snapshot shows `[redacted]`. Excluded from `persistedFields()`. |
| Is this value a cache or derived artifact? | `@transient` | Excluded from both views. |

Two combinations matter in practice. A field with `@persist` and `@redact` is never saved, because redaction removes it from persistence. A field with `@state_key` and `@persist` has two keys: the snapshot uses the state key and storage uses the persist key. Keep the two names distinct when they serve different consumers, and state the difference in a comment next to the record.

## The StateSnapshot derive

`StateSnapshot` is a trait with two methods. Attach `derives StateSnapshot` to a record and the compiler generates implementations of both:

| Method | Returns |
| --- | --- |
| `snapshot(self: &Self)` | Visible `(key, value)` pairs in field declaration order. Redacted fields keep their key but show `[redacted]`. Transient fields are omitted. |
| `persistedFields(self: &Self)` | `(storageKey, value)` pairs for fields marked `@persist`. Redacted and transient fields are omitted even when they carry `@persist`. |

Import the trait with the derive:

```pudu
import PuduLangSmf.Core.Attributes {StateSnapshot}
```

## How it works

The derive is expanded for each record when the program is compiled. The steps for each method are the same.

1. The expansion visits each field of the record in declaration order. It only includes fields whose type implements `Show`.
2. For `snapshot`, a transient field is skipped. For every other field, the key is the `@state_key` value when present, or the field name otherwise. The value is `[redacted]` for a redacted field, and the field's `Show` text for any other field.
3. For `persistedFields`, a field is included only when it has `@persist` and has neither `@transient` nor `@redact`. The key is the value given to `@persist`, and the value is the field's `Show` text.
4. The results are returned as arrays of pairs, in the order the fields were visited, so the same record always produces the same output.

Because the expansion reads the attributes when it is compiled, changing an attribute changes the generated code, not a lookup that happens at run time.

## A worked example

Start with a session record that mixes every attribute:

```pudu
@injectable("root")
type SessionState = {
  @state_key("user_id") id: Int,
  @persist("session.theme") theme: Str,
  @redact apiToken: Str,
  @transient scratch: Int
} derives StateSnapshot
```

Create a value and read both views:

```pudu
let state = SessionState{id: 42, theme: "dark", apiToken: "secret-123", scratch: 99}

let visible = state.snapshot()
// [("user_id", "42"), ("theme", "\"dark\""), ("apiToken", "[redacted]")]

let saved = state.persistedFields()
// [("session.theme", "\"dark\"")]
```

Read the output carefully:

- `id` appears as `user_id` because `@state_key` renamed it. The value is `42`.
- `apiToken` is still in the snapshot under its own name, but its value is `[redacted]`. The secret is never rendered.
- `scratch` is missing from both results because it is `@transient`.
- `theme` is saved under the storage key `session.theme`, not under its field name. Its value is `"dark"` with the quotes included, because values are rendered with `Show`, and `Show` for `Str` quotes the text.

Storage keys and snapshot keys are independent. `@state_key` changes only the snapshot key. `@persist` decides both whether a field is saved and what key it is saved under.

## A second example: a cart record

This record uses the same rules on different types. The integer field is rendered without quotes, and the transient field disappears from both views.

```pudu
type CartState = {
  @state_key("item_count") items: Int,
  @persist("cart.currency") currency: Str,
  @redact coupon: Str,
  @transient renderCount: Int
} derives StateSnapshot

let cart = CartState{items: 3, currency: "USD", coupon: "SAVE10", renderCount: 7}

let visible = cart.snapshot()
// [("item_count", "3"), ("currency", "\"USD\""), ("coupon", "[redacted]")]

let saved = cart.persistedFields()
// [("cart.currency", "\"USD\"")]
```

## Checking the output in a test

Use a schema to assert the exact output, so that a later change to an attribute fails a test instead of silently changing a payload:

```pudu
import PuduLangSmf.Core.Security as Security
import PuduLangValidator.Validator as Validator

type SnapshotFacts = { snapshot: Array[(Str, Str)], persisted: Array[(Str, Str)] }

fn snapshotSchema() -> Validator.Validator[SnapshotFacts] {
  Security.schema([
      Security.check("snapshot", |f: SnapshotFacts| f.snapshot, |xs: Array[(Str, Str)]| xs == [("user_id", "42"), ("theme", "\"dark\""), ("apiToken", "[redacted]")], "Snapshot", "The snapshot must rename, redact, and skip transient fields."),
      Security.check("persisted", |f: SnapshotFacts| f.persisted, |xs: Array[(Str, Str)]| xs == [("session.theme", "\"dark\"")], "Persisted", "Only persisted fields may be saved.")
    ])
}
```

Build the facts from a value and validate them:

```pudu
let facts = SnapshotFacts{snapshot: state.snapshot(), persisted: state.persistedFields()}
let schema = snapshotSchema()
let passed = Validator.validate(&schema, facts).isValid
```

See [Testing](testing.md) for how these checks run inside a test suite.

## Which fields are included

The derive only visits fields whose type implements `Show`. A field of a type without a `Show` instance is skipped silently, so it never appears in a snapshot. If a field is missing from the output, check its type before checking the attributes.

The derive also treats each attribute independently:

| Field annotations | In `snapshot()` | In `persistedFields()` |
| --- | --- | --- |
| none | Yes, under its field name | No |
| `@state_key("k")` | Yes, under `k` | No |
| `@persist("p")` | Yes, under its field name | Yes, under `p` |
| `@redact` | Yes, value `[redacted]` | No |
| `@transient` | No | No |

## Behaviour details

- The order of pairs follows the order of fields in the record. Renaming a field with `@state_key` does not move it.
- A `@redact` field keeps its key in the snapshot, so a consumer can tell that a value exists without seeing it.
- Values are rendered with `Show` at the moment the method is called. The output is text, so a numeric field compares as the text of the number.
- A record with no attributes still derives both methods. `snapshot` returns every `Show` field under its own name, and `persistedFields` returns an empty array.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| A field is missing from `snapshot()` | Its type does not implement `Show`, or it is `@transient` | Check the field type first, then the annotations |
| A secret appears in `persistedFields()` | The field has `@persist` but no `@redact` | Add `@redact`, or remove `@persist` so the secret is never saved |
| The saved key is the field name | The field has no `@persist` annotation | Add `@persist("key")` to the field |
| The snapshot key is not the name you expect | `@state_key` renamed the field | Compare with the `@state_key` value, not the field name |
| A string comparison fails in a test | The `Str` value includes its quotes | Compare against `"\"dark\""`, not `"dark"` |
| A `@persist` field is not saved after a reload | The field is also `@transient` or `@redact` | Remove the conflicting attribute |

## Common mistakes

- **Expecting `@redact` to protect a persisted value.** Redaction removes the field from `persistedFields()`, so a secret that needs to be saved must not be redacted. Keep secrets out of `@persist`.
- **Reading `@state_key` as a storage key.** `@state_key` affects only `snapshot()`. Use `@persist` for the key a value is saved under.
- **Adding `@transient` to a field that must survive a reload.** Transient fields are omitted from every output, including hydration payloads built from `snapshot()`.
- **Comparing snapshot values to unquoted text.** Strings are rendered with `Show`, so the value of a `Str` field includes its quotes. Compare against `"\"dark\""`, not `"dark"`.
- **Assuming the marker attributes change output.** `@injectable`, `@input_field`, and `@model_field` do not affect the derive.

## Next steps

- [SignalStore and Entities](store.md): keeping annotated records inside a composable store.
- [Resources and HTTP](resources.md): loading records from a server.
- [Signal forms](forms.md): using a record as a form model.
- [Testing](testing.md): asserting snapshot output in a test suite.
