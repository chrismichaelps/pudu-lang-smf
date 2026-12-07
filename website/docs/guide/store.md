---
title: SignalStore & Entities
description: Keep domain state in a SignalStore with derived selectors, named actions, outcome-based commands, undo and redo, and normalized entity collections.
---

## What a store is for

Local signals work well for a single value. Domain state, such as a cart, a list of users, or a document being edited, usually has several fields, several writers, and several readers. A `SignalStore` gives that state one owner. Every change goes through a named action, the store records the action label and the previous state, and readers select only the part they need.

The store is built on a `WritableSignal` of the state, so reading it inside a computed value or an effect tracks it the same way as any other signal. The store adds four things on top of that signal:

- Named actions. Each patch carries a label that is recorded in the action log.
- Bounded history. The store keeps the previous states so they can be stepped back and forth.
- Outcome-based commands. A command can refuse a change and report why, and the state stays untouched.
- Optional structured logging. Attach a logger and each patch and rejection is written as a log event.

The store lives in `PuduLangSmf.Store.SignalStore`. The facade creates one with `Smf.store`.

## Creating a store

Create a store from an injector with a name and an initial state. The name appears in logs and diagnostics:

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Store.SignalStore as SignalStore

let env = Smf.createEnvironment("shop", [])
let cart = Smf.store(&env, "cart", 0)

let count = SignalStore.state(&cart) // 0
```

`SignalStore.state` reads the current value with dependency tracking. `SignalStore.asReadonly` returns the same state as a read-only `Signal`, which is the right shape to hand to components that must not write it.

## Patching state with named actions

Use `SignalStore.patchState` to change the state. The second argument is the action label, and the third is a pure transform from the previous state to the next:

```pudu
SignalStore.patchState(&cart, "add-item", fn(n: Int) -> Int { n + 1 })
SignalStore.patchState(&cart, "add-item", fn(n: Int) -> Int { n + 1 })

let total = SignalStore.state(&cart)          // 2
let labels = SignalStore.actionLog(&cart)     // ["add-item", "add-item"]
```

A patch that does not change the state does not record history. The store compares the version before and after the write, so a transform that returns an equal value leaves the action log untouched.

Keep transforms pure. A transform should compute the next state from its argument and nothing else. Side effects belong in effects, which read the store and react to changes.

## Deriving selectors

`SignalStore.select` creates a lazy, memoized `Computed` from the state. Use it to expose just the data a view needs:

```pudu
import PuduLangSmf.Signals.Computed as Computed

let doubled = SignalStore.select(&cart, |n: &Int| *n * 2)
let value = Computed.get(&doubled) // 4 after two adds
```

The projection receives a reference to the state and returns the selected value. Because the result is a `Computed`, it only recomputes when the part of the state it read has changed.

## Commands that can refuse

`SignalStore.dispatchOutcome` runs a command that returns a `PuduLangMediator.Outcome[S, E]`. A successful outcome patches the store under the action label. A refused outcome leaves the state unchanged and is returned to the caller:

```pudu
import PuduLangMediator as Messaging

let added = SignalStore.dispatchOutcome(&cart, "add-four", |n: &Int| Messaging.succeed(*n + 4))
let denied: Messaging.Outcome[Int, Str] = SignalStore.dispatchOutcome(&cart, "deny", |_n: &Int| Messaging.refuse("forbidden"))
```

The first call succeeds and the state gains four. The second is refused with `"forbidden"`, so the state and the action log are not changed. A rejection is also written to the logger as a warning when one is attached.

Use `dispatchOutcome` when the transition has rules, such as a stock check or a permission check, and the caller needs to know why it was refused.

## Logging

Attach a `PuduLangLog.Logger` to receive patch and rejection events:

```pudu
import PuduLangLog.Logger as Logger

let logged = SignalStore.withLogger(&cart, Logger.none())
```

`withLogger` returns a copy of the store, so bind the result and use it from then on. `Logger.none()` discards events, which is useful in tests. Pass a real logger in production code to see each action as it happens.

## Time-travel with undo and redo

Undo and redo are gated behind the `time-travel` feature in `pudu.toml`. Enable it before calling these functions:

```toml
[unstable]
features = ["time-travel"]
```

With the feature enabled, step through the history:

```pudu
let st = Smf.store(&env, "counter", 0)

SignalStore.patchState(&st, "inc", |n: Int| n + 1)   // 1
SignalStore.patchState(&st, "inc", |n: Int| n + 1)   // 2

let depth = SignalStore.historyDepth(&st)           // 2
let didUndo = SignalStore.undo(&st)                 // true, state is 1
let didRedo = SignalStore.redo(&st)                 // true, state is 2
```

`undo` returns `false` when there is nothing to undo, and `redo` returns `false` when there is nothing to redo. Patching after an undo discards the redo stack, so the new change starts a new branch of history:

```pudu
let _ = SignalStore.undo(&st)                          // state is 1
SignalStore.patchState(&st, "branch", |n: Int| n + 10) // state is 11
let redoAvailable = SignalStore.redo(&st)              // false
```

The history is bounded by an internal limit, so the oldest snapshots are dropped once it is full. Do not rely on undo reaching arbitrarily far back.

## Normalized entities

A list of records is easy to store but awkward to update by id. `PuduLangSmf.Store.Entities` keeps the records in a `Map` keyed by id, plus an array of ids that preserves insertion order. You get fast lookups without losing the order in which items were added.

Create an empty collection with `Smf.entities` and make changes through the `Entities` functions. Each change returns a new collection:

```pudu
import PuduLangSmf.Store.Entities as Entities

let col0: Entities.EntityCollection[Str] = Smf.entities()
let col1 = Entities.upsertMany(&col0, &[("u1", "Ada"), ("u2", "Grace")])
let col2 = Entities.patch(&col1, "u2", |s: Str| s + " Hopper")
let col3 = Entities.remove(&col2, "u1")

let names = Entities.all(&col3)              // ["Grace Hopper"]
let count = Entities.count(&col3)            // 1
let found = Entities.get(&col3, "u2")        // Some("Grace Hopper")
```

Use these functions to work with the collection:

| Function | Purpose |
| --- | --- |
| `Entities.upsert(&col, id, item)` | Insert or replace one entity, keeping its original position. |
| `Entities.upsertMany(&col, &pairs)` | Apply a batch of `(id, entity)` pairs in order. |
| `Entities.patch(&col, id, transform)` | Transform one stored entity. A missing id leaves the collection unchanged. |
| `Entities.remove(&col, id)` | Delete one entity. A missing id leaves the collection unchanged. |
| `Entities.get(&col, id)` | Return `Some(item)` or `None`. |
| `Entities.has(&col, id)` | Test whether an id is present. |
| `Entities.count(&col)` | Number of stored entities. |
| `Entities.all(&col)` | Every entity, in insertion order. |
| `Entities.filter(&col, predicate)` | Matching entities, in insertion order. |

To keep entities inside a store, put the collection in the store's state. Patch the store with a transform that calls `Entities.upsert` or `Entities.remove`, so the change is recorded in the action log and the history.

## Common mistakes

- **Expecting `patch` or `remove` to fail on a missing id.** Both return the collection unchanged. Check `Entities.has` first if a missing id should be an error.
- **Mutating state outside a patch.** Writes to the underlying signal bypass the action log and history. Route every change through `patchState` or `dispatchOutcome`.
- **Calling undo or redo without the feature.** The functions are `@unstable("time-travel")`. Enable the feature in `pudu.toml` first.
- **Reusing a pre-undo handle after branching.** After a new patch, the redo stack is empty. Do not assume a redo still succeeds.
- **Putting side effects in transforms.** A transform runs once per patch and its result becomes the new state. Keep it a pure function of its input so that the recorded history stays meaningful.

## Next steps

- [State attributes and derives](attributes.md): annotating the records stored in a store.
- [Resources and HTTP](resources.md): loading remote data into a store.
- [Signal forms](forms.md): editing a store-held model through a form.
- [Testing](testing.md): exercising store actions in a test suite.
