---
title: Signals & Reactivity
description: Writable signals, lazy computed values, linked state, effects, batching, and component bindings in the Pudu SMF reactive runtime.
---

Signals hold state that changes over time. When code reads a signal inside a derived value or an effect, the runtime records that read. The dependent code runs again when the value changes, so you never subscribe or list dependencies by hand.

This page introduces the primitives and how they fit together. Each primitive has its own page with the full behaviour and more examples. Start with the sections below, then follow the links at the end.

## How the runtime tracks reads

Every injector owns an isolated reactive runtime, an `Epoch.Runtime`. It is created when you call `Smf.createEnvironment`, and every signal, computed value, linked signal, and effect you create through that environment shares its clock.

Each write that changes a value advances the runtime's epoch and stamps the signal with a new version. A consumer records the version of every producer it reads. The next time the consumer is checked, the runtime compares those stored versions with the current ones. Nothing runs when all versions match.

The four primitives differ in who writes them and when their code runs:

| Primitive | Read with | Written with | Runs on change |
|---|---|---|---|
| `WritableSignal[T]` | `Signal.get`, `Signal.peek` | `Signal.set`, `Signal.update` | No, it only stores a value |
| `Computed[T]` | `Computed.get`, `Computed.peek` | Not writable, derived from signals | No, recomputed lazily on the next read |
| `LinkedSignal[S, T]` | `Linked.get`, `Linked.peek` | `Linked.set`, `Linked.update` (local override) | No, reset lazily when its source changes |
| `EffectRef` | Not read | Not written, it runs side effects | Yes, after every write that affects it |

## Writable signals

A writable signal stores one typed value inside its environment. Create it with `Smf.signal`, then write and read it through the `Signal` module.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Signal as Signal

let env = Smf.createEnvironment("counter", [])
let count = Smf.signal(&env, 0)

Signal.set(&count, 5)
Signal.update(&count, |n: Int| n + 1)
let current = Signal.get(&count) // 6
```

`Signal.set` replaces the value. `Signal.update` passes the current value to a pure transform and writes the result as one step, so two concurrent updates never lose a write. `Signal.get` returns the value and records a dependency when it runs inside a computed value or an effect. `Signal.peek` returns the value without recording anything.

Writes compare the new value with the held value using structural equality by default. A write that produces an equal value does nothing: the version stays the same and no effect reruns. For a domain-specific comparison, create the signal with `Signal.createWith` and pass an `Equality[T]` comparator. The comparator takes two borrowed values and returns a `Bool`, the same shape as the default.

```pudu
fn sameTrack(left: &Str, right: &Str) -> Bool { *left == *right }

let track = Signal.createWith(&env.rt, "intro", sameTrack)
```

### Read-only views

Services often own a writable signal but expose only reading to their callers. `Signal.asReadonly` returns a `Signal[T]` view that can be read and inspected but not written:

```pudu
let visibleCount = Signal.asReadonly(&count)
let value = Signal.read(&visibleCount)
let version = Signal.signalVersion(&visibleCount)
```

`Signal.peekSignal` reads the view without recording a dependency, the same way `Signal.peek` does for a writable signal.

## Computed values

A computed value derives its result from other signals. Its derivation function is evaluated lazily. It runs only when someone reads it, and it is skipped when none of the signals it read have changed since the last evaluation.

```pudu
let price = Smf.signal(&env, 100)
let qty = Smf.signal(&env, 2)
let total = Smf.computed(&env, fn() -> Int {
  Signal.get(&price) * Signal.get(&qty)
})

let amount = Computed.get(&total) // 200
```

No dependency list is needed. The runtime records each signal that `Signal.get` reads during the derivation. Read the full behaviour, including equality and cycle detection, on the [computed values](signals/computed.md) page.

## Linked signals

A linked signal is writable local state that depends on a source signal. Whenever the source changes, the local value resets to what the derivation returns for the new source. Use it for a selection that should follow a list, such as a shipping method chosen from the options currently offered.

```pudu
let options = Smf.signal(&env, ["Standard", "Express"])
let selected = Smf.linkedSignal(
  &env,
  Signal.asReadonly(&options),
  fn(opts: Array[Str], _prev: Option[Linked.Previous[Array[Str], Str]]) -> Str {
    opts[0]
  }
)

Linked.set(&selected, "Express")
Signal.set(&options, ["Overnight", "Priority"])
let reset = Linked.get(&selected) // "Overnight"
```

The full behaviour, including how to keep a user's choice when it is still valid, is on the [writable LinkedSignal](signals/linked.md) page.

## Effects and untracked reads

An effect runs a side effect and re-runs it after a write to any signal it read. Create one with `Smf.effect`. The effect runs once immediately and is destroyed together with its injector.

```pudu
import PuduLangSmf.Core.Callback {Callback, CallbackOf}
import Std.Sync as Sync

let seen = Sync.cell(0)
let eff = Smf.effect(&env, fn(onCleanup: CallbackOf[Callback]) -> () {
  let current = Signal.get(&count)
  let _ = Sync.set(&seen, current)
  onCleanup(fn() -> () { let _ = Sync.set(&seen, 0) })
})
```

`Smf.untracked` runs a function without recording any read it makes. Use it inside an effect for values that should be read but should not cause a rerun. The full lifecycle, cleanup timing, and testing helpers are on the [effects](signals/effects.md) page.

## Batching writes

Each write that changes a value normally reruns the effects that depend on it. When several writes belong together, wrap them in `Smf.batch`. Effects wait until the outermost batch returns and then run once for all the writes.

```pudu
let first = Smf.signal(&env, "Ada")
let last = Smf.signal(&env, "Lovelace")

Smf.batch(&env, fn() -> () {
  Signal.set(&first, "Grace")
  Signal.set(&last, "Hopper")
})
```

`Smf.batch` returns the value of the function it runs, so `let total = Smf.batch(&env, fn() -> Int { ... })` also works.

## Component bindings

Components talk to their parents through three binding kinds. Each one lives in the environment of the component that declares it.

- `Smf.input` declares an optional input with a default value. The parent binds the value with `Binding.bindInput`, and the component reads it with `Binding.readInput`.
- `Smf.output` declares a typed event emitter. Parents attach a listener with `Binding.subscribe`, and the component sends values with `Binding.emit`.
- `Smf.model` declares a two-way value. `Binding.setModel` updates it and notifies the model's change emitter only when the value actually changed.

```pudu
let title = Smf.input(&env, "title", "Untitled")
let saved: Binding.OutputEmitter[Str] = Smf.output("saved")
let checked = Smf.model(&env, "checked", false)

let lastSaved: Sync.Cell[Str] = Sync.cell("")
Binding.subscribe(&saved, fn(name: Str) -> () { let _ = Sync.set(&lastSaved, name) })
Binding.setModel(&checked, true)
```

Mounting and wiring components are covered on the [components](components.md) page.

## Keyed lists and pure pipes

Two helpers support rendering-oriented work:

- `Track.diff` compares two ordered lists by a key and reports which items were added, removed, kept, or moved. It produces the smallest set of changes a renderer needs.
- `Smf.pipe` wraps a pure transform, such as formatting a number, in a memoized `Pipe`. It returns the cached output when the input equals the previous input.

Both are described in [keyed tracking and pure pipes](signals/track-and-pipes.md).

## Functions

| Function | Purpose |
|---|---|
| `Smf.createEnvironment(name, providers)` | Create the injector and reactive runtime that own the signals in this guide |
| `Smf.signal(&env, initial)` | Create a writable signal with structural equality |
| `Signal.createWith(&env.rt, initial, equal)` | Create a writable signal with a custom comparator |
| `Signal.set(&sig, next)` | Replace the value when it differs from the current one |
| `Signal.update(&sig, transform)` | Transform the current value and write the result atomically |
| `Signal.get(&sig)` | Read the value and record a dependency |
| `Signal.peek(&sig)` | Read the value without recording a dependency |
| `Signal.version(&sig)` | Read the current version of a writable signal |
| `Signal.asReadonly(&sig)` | Expose a read-only `Signal[T]` view |
| `Signal.read(&view)` | Read a `Signal[T]` view with dependency tracking |
| `Smf.computed(&env, derive)` | Create a lazy memoized computed value |
| `Smf.linkedSignal(&env, source, compute)` | Create a writable value that resets when `source` changes |
| `Smf.effect(&env, runner)` | Create an effect tied to the environment's lifetime |
| `Smf.batch(&env, action)` | Group writes so effects run once after the outermost batch |
| `Smf.untracked(&env, action)` | Run a function without recording dependencies |
| `Smf.input(&env, name, default)` | Declare an optional component input |
| `Smf.output(name)` | Declare a typed component output emitter |
| `Smf.model(&env, name, initial)` | Declare a two-way component model |
| `Smf.pipe(name, transform)` | Create a memoized pure transform |

## Common mistakes

- **Reading outside a consumer.** A `Signal.get` outside a computed value or an effect returns the value but subscribes nothing. Use `Signal.peek` when you only want the value, and `Signal.get` only inside code that should rerun.
- **Writing a signal from its own transform.** `Signal.update` holds the signal's lock while the transform runs. The transform must not write the same signal.
- **Expecting effects during a batch.** Inside `Smf.batch`, effects are held. Read the effect's output after the batch returns.
- **Mixing environments.** Each environment has its own runtime. Keep one reactive graph inside one environment. A computed value cannot track a signal that belongs to another environment, because the read is recorded on the signal's own runtime.
- **Assuming equal writes notify.** A write of an equal value changes nothing. Effects do not rerun, and computed values keep their version.

## Next steps

- [Lazy computed values](signals/computed.md) covers derivation, caching, and cycle detection.
- [Writable LinkedSignal](signals/linked.md) covers local overrides and resetting on source changes.
- [Effects and untracked reads](signals/effects.md) covers cleanup, batching, and testing with a test bed.
- [Keyed tracking and pure pipes](signals/track-and-pipes.md) covers list reconciliation and memoized transforms.
- [SignalStore and entities](store.md) builds domain state on top of signals.
- [Components](components.md) shows how bindings connect parents and children.
- [Testing](testing.md) explains the test bed and deterministic effect flushing.
