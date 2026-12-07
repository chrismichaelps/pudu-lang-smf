---
title: Custom Events & Models
description: Emit typed events with OutputEmitter and synchronize two-way state with ModelSignal.
---

> [!TIP]
> This guide assumes you have read [Essentials](../essentials.md) and [Signals](../signals.md).

## Outputs send events upward

An output is how a component tells its parent that something happened. In Pudu SMF an output is a `Binding.OutputEmitter[T]`, a typed channel. The component emits a payload, and every listener subscribed to the channel receives it synchronously, in subscription order.

Use an output for a one-way event such as "the item was saved" or "the selection changed." Use a model, covered below, when the value must be read and written in both directions.

## Creating and emitting an output

Create an emitter with `Smf.output(name)`, subscribe a listener with `Binding.subscribe`, and send a payload with `Binding.emit`. The emitter's type parameter fixes the payload type, so a listener and an emitter must agree on it:

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Binding as Binding

let saved: Binding.OutputEmitter[Str] = Smf.output("saved")

Binding.subscribe(&saved, fn(id: Str) -> () {
  // store the saved entity ID
})

Binding.emit(&saved, "order-42")
```

`Binding.subscribe` returns nothing. Keep the emitter, not a subscription handle, because the emitter is the value that holds the listener list.

## Scoping listeners to a component

A listener that outlives its component leaks work and can fire after the component is gone. `Binding.subscribeIn` ties the subscription to a `DestroyRef`, so destroying that registry clears the listener list. Inside a component, pass the context's registry:

```pudu
import PuduLangSmf.Web.Component as Component

let spec = Component.define("app-watcher", fn(ctx: &Component.Context) -> H.Node {
  Binding.subscribeIn(&saved, &ctx.destroyRef, fn(id: Str) -> () {
    // react while this component is mounted
  })

  H.p().says("Watching")
})
```

After `Component.destroy` runs, the listener no longer receives emissions.

## Two-way models

When a child both reads and updates a value the parent owns, such as a toggle, a filter, or a tab selection, use a model. `Smf.model(&env, name, initial)` returns a `Binding.ModelSignal[T]`, which combines a readable signal with a `changed` emitter:

```pudu
let query = Smf.model(&env, "query", "")

Binding.setModel(&query, "signals")
let value = Binding.getModel(&query) // "signals"
```

`Binding.setModel` writes the value and emits on the `changed` emitter only when the value actually changed. Writing the same value again emits nothing, so a parent that listens for changes sees each real update once.

```pudu
Binding.subscribe(&query.changed, fn(next: Str) -> () {
  // persist the new query
})
```

`Binding.updateModel(&query, transform)` is the same as `setModel`, but it computes the next value from the current one with a pure transform:

```pudu
Binding.updateModel(&query, fn(current: Str) -> Str { current + "!" })
```

## Read-only views of a model

A child that should display a model without writing it can take a read-only view with `Binding.modelReadonly`. The view is a `Signal.Signal[T]`, so it cannot be written, and reading it records a dependency like any other signal:

```pudu
let view = Binding.modelReadonly(&query)
let shown = Smf.computed(&env, fn() -> Str { Signal.read(&view) })
```

## Checking emitted values in a test

A test should confirm what an emitter sent, not only that it ran. Capture each payload in a `Sync.Cell`, then read the cell after the action. This is the pattern `PuduLangSmf.SignalsTest` uses for bindings:

```pudu
import Std.Result as Result
import Std.Sync as Sync

let emitted: Sync.Cell[Str] = Sync.cell("")
let out: Binding.OutputEmitter[Str] = Smf.output("saved")

Binding.subscribe(&out, fn(msg: Str) -> () { let _ = Sync.set(&emitted, msg) })
Binding.emit(&out, "ok")

let seen = Result.unwrapOr(Sync.get(&emitted), "")
// seen is "ok"
```

For a model, subscribe to `changed` the same way and check the flag. A `setModel` call with the value it already holds leaves the flag unchanged, which is the behavior to assert when a parent must not be notified of no-op writes.

## Functions used on this page

| Function | Purpose |
|----------|---------|
| `Smf.output(name)` | Creates a typed `OutputEmitter` |
| `Binding.subscribe(&emitter, listener)` | Adds a listener to an emitter |
| `Binding.subscribeIn(&emitter, &destroyRef, listener)` | Adds a listener cleared on destroy |
| `Binding.emit(&emitter, payload)` | Sends a payload to every listener |
| `Smf.model(&env, name, initial)` | Creates a two-way `ModelSignal` |
| `Binding.getModel(&model)` | Reads the model value with dependency tracking |
| `Binding.setModel(&model, next)` | Writes a value and emits on change |
| `Binding.updateModel(&model, transform)` | Writes a value derived from the current one |
| `Binding.modelReadonly(&model)` | Returns a read-only signal view |

## How it works

An output is a record that holds a name and a `Sync.Cell` of listeners. `Binding.output` creates the cell with an empty list. `Binding.subscribe` reads the current list, appends the listener, and stores the new list back in the cell. `Binding.emit` reads the list once, then calls each listener with the payload in the order the listeners were added. Because the list is read before the loop starts, a listener that subscribes during an emission is not called for that emission.

`Binding.subscribeIn` does the same registration and also adds a cleanup hook to the `DestroyRef` it receives. When the registry is destroyed, the hook writes an empty list to the emitter's cell. After that, emissions reach no listeners. The emitter itself stays valid, so a new subscription made later is delivered normally.

A model is an output plus a signal. `Binding.setModel` reads the signal's version before the write and again after it. If the version changed, the model emits its new value on the `changed` output. Equal writes do not change the version, so they emit nothing. `Binding.updateModel` computes the next value from the current one with `Signal.peek`, which reads without recording a dependency, and then delegates to `setModel`.

The example below follows the scoped listener test. A counter is bumped by two emissions before the registry is destroyed, and a third emission after destruction must not reach the listener.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Core.DestroyRef as DestroyRef
import PuduLangSmf.Signals.Binding as Binding
import Std.Result as Result
import Std.Sync as Sync

let emitter: Binding.OutputEmitter[Int] = Binding.output("saved")
let ref = DestroyRef.create()
let seen = Sync.counter(0)

Binding.subscribeIn(&emitter, &ref, fn(n: Int) -> () { let _ = Sync.increment(&seen, n) })
Binding.emit(&emitter, 3)
DestroyRef.destroy(&ref)
Binding.emit(&emitter, 4)

let total = Result.unwrapOr(Sync.count(&seen), 0)   // 3
```

The total is 3. The emission of 4 happens after the registry is destroyed, so the listener list is already empty. The same pattern works inside a component, where the registry comes from `Injector.destroyRef(&ctx.injector)` or from `ctx.destroyRef`.

## Choosing an output or a model

Both mechanisms send values upward, but they differ in what the child is allowed to do with the value afterwards. An output is fire and forget. The child emits and keeps no obligation to the parent. A model is shared state. The child reads it, writes it, and the parent sees every change as it happens.

| Situation | Use | Reason |
|-----------|-----|--------|
| The child reports that something happened | Output | One notification, no value to read back |
| The child reports a value the parent may store | Output | The parent receives a payload and decides what to keep |
| Both sides read and write one value | Model | Writes from either side go through `setModel` and notify the other side |
| The child only displays a value the parent owns | Model read-only view | `modelReadonly` prevents writes from the child |

An output that is emitted with the same payload twice fires twice, because the emitter does not compare payloads. A model that is set to the same value twice fires once, because the version check suppresses the second change.

## Behaviour details

- Listeners are called synchronously, inside `emit`, before `emit` returns. A listener that does slow work blocks the emitter, so push heavy work elsewhere.
- `Binding.subscribe` never returns a handle, so there is no per-listener unsubscribe. Use `subscribeIn` with a registry whenever the listener should end with a component.
- A model's `changed` output carries the new value, not the old one. Read the model with `Binding.getModel` when the previous value is needed.
- `Binding.modelReadonly` returns a `Signal` view of the model. It shares the model's state, so reads through the view see every write made through the model.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| A listener never runs | The listener was subscribed after the emission it was meant to see | Subscribe before the emitting code runs, usually during mount |
| A listener runs after the component is destroyed | `subscribe` was used instead of `subscribeIn` | Switch to `subscribeIn` with `ctx.destroyRef` |
| A model listener does not fire on a write | The new value equals the current value | Expected behaviour. Write a different value when a notification is needed |
| The counter in a test stays at zero | The emission happened after the registry was destroyed, or the test read the cell before emitting | Read the counter after the emission and destroy the registry only when the test is finished |
| A parent receives stale data from a child | The parent read the model before the child wrote it | Read the value in the `changed` listener, or read the model again after the write |

## Common mistakes

- Listening on `changed` expecting it to fire for equal writes. It fires only when the value changes, so do not rely on it as a heartbeat.
- Subscribing with `Binding.subscribe` inside a component and never clearing it. Use `subscribeIn` with the context's `destroyRef` so the listener goes away with the component.
- Emitting a payload type that differs from the emitter's type parameter. The compiler rejects this, so keep the emitter and listener types in step.
- Using a model for one-way events. A model is for shared state that both sides read. For a single notification, a plain output is simpler and clearer.
- Writing a model from a listener on the same model. That can loop, because each change emits again, so guard the write.

## Next steps

- [Accepting data with inputs](inputs.md) covers the values a parent sends down.
- [Lifecycle and teardown](lifecycle.md) explains the destroy registry that `subscribeIn` uses.
- [Anatomy of components](index.md) shows how outputs fit into a spec.
- [Components and directives](../components.md) returns to the section overview.
