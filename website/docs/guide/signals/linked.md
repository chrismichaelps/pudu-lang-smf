---
title: Writable LinkedSignal
description: Writable derived state that resets from its source signal when the source changes, with local overrides and access to the previous value.
---

> [!TIP]
> Read [Lazy computed signals](computed.md) first. A linked signal uses the same version and equality ideas, and the choice between the two depends on whether local writes are needed.

A linked signal is a value that starts from a source signal and can also be written locally. It behaves like a derived value until someone sets it, and it goes back to being derived as soon as the source changes. That combination fits state that is partly computed and partly chosen by the user, such as a selected shipping method, a default tab, or a current page in a list that can be re-filtered.

A computed value cannot be written. A writable signal keeps whatever you last set, even when its inputs change. A linked signal sits between the two: writes are kept until the source changes, and then the derivation takes over again.

## Creating a linked signal

Create a linked signal with `Smf.linkedSignal`. It takes the environment, a read-only source, and a compute function. The compute function receives the new source value and an optional record of the previous source and derived values.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Linked as Linked
import PuduLangSmf.Signals.Signal as Signal

let env = Smf.createEnvironment("checkout", [])
let options = Smf.signal(&env, ["Standard", "Express"])
let selected = Smf.linkedSignal(
  &env,
  Signal.asReadonly(&options),
  fn(opts: Array[Str], _prev: Option[Linked.Previous[Array[Str], Str]]) -> Str {
    opts[0]
  }
)

let initial = Linked.get(&selected) // "Standard"
```

The source is passed as `Signal.asReadonly(&options)`, a read-only view. The linked signal can observe the source but cannot write it, so the source stays under the control of the code that owns it.

## Reading and writing

`Linked.get` returns the current value and records it as a dependency of any enclosing computed value or effect. `Linked.peek` returns the value without recording a dependency.

Writing is done with `Linked.set`, which replaces the value until the source next changes. `Linked.update` applies a pure transform to the current value and stores the result the same way.

```pudu
Linked.set(&selected, "Express")
let chosen = Linked.get(&selected) // "Express"

Linked.update(&selected, |method: Str| method + " (gift wrap)")
```

A `Linked.set` with a value equal to the current one does nothing. Only a change bumps the version and notifies effects that depend on the linked signal.

## How it works

A linked signal stores a small state record: whether it has computed yet, the source version it last saw, the last source value, the held derived value, and its version. Nothing is recomputed when the source is written. All the work happens on the next read.

1. A read first compares the source's current version with the stored one. If they match and a value is held, the held value is returned. This is how a local write survives reads until the source changes.
2. Otherwise the runtime reads the new source value and builds the previous pair from the last source value and the last held value. The held value includes any local write.
3. It calls the compute function with the new source value and that pair. The result is compared with the held value using the equality rule. If they are equal, the version stays. If not, the version becomes the current epoch.
4. The updated state is stored, and the new value is returned to the reader.

`Linked.set` follows the same first step. It resolves any pending reset before it compares the new value, so a write after a source change is measured against the freshly computed value, not against the stale one.

## How resets happen

A reset is driven by the source's version. When the source is written, its version advances. The linked signal does not recompute at the moment of the write. It compares the source version with the one it last saw the next time it is read, and it recomputes only then.

The steps on the next read are:

1. The linked signal compares the source version with the stored one. If they match and a value is held, that value is returned.
2. Otherwise it reads the new source value and builds the previous pair from the last source value and the last held value. The held value includes any local write.
3. It calls the compute function with the new source value and that pair. The result becomes the held value.

```pudu
Signal.set(&options, ["Overnight", "Priority"])
let reset = Linked.get(&selected) // compute ran with the new options
```

Effects that read the linked signal are notified by the source write, and their dependency check reads the linked signal's version. That check performs the reset, so an effect sees the new value without extra work.

## Keeping a user's choice

The compute function can read the previous pair to keep a user's selection when it is still offered. The previous pair is an `Option[Linked.Previous[S, T]]`, with `source` holding the previous source value and `value` holding the previous derived value. It is `None` on the first computation.

The helper below checks membership with a loop:

```pudu
fn contains(opts: Array[Str], wanted: Str) -> Bool {
  var found = false

  for opt in opts {
    if opt == wanted { found = true }
  }
  found
}

let selected = Smf.linkedSignal(
  &env,
  Signal.asReadonly(&options),
  fn(opts: Array[Str], prev: Option[Linked.Previous[Array[Str], Str]]) -> Str {
    match prev {
      case Some(p) => if contains(opts, p.value) { p.value } else { opts[0] }
      case None => opts[0]
    }
  }
)

Linked.set(&selected, "Express")
Signal.set(&options, ["Standard", "Express", "Overnight"])
let kept = Linked.get(&selected) // "Express", still offered
Signal.set(&options, ["Overnight", "Priority"])
let reset = Linked.get(&selected) // "Overnight", the choice is gone
```

The first update keeps the user's choice because `Express` is still in the list. The second update removes it, so the compute function falls back to the first option.

## Worked example: the selection suite

The signals test suite checks the same lifecycle with a single compute function that always returns the first option. A local write holds until the source changes, and then the derived value comes back.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Linked as Linked
import PuduLangSmf.Signals.Signal as Signal

let env = Smf.createEnvironment("linked-test", [])
let options = Smf.signal(&env, ["Standard", "Express"])
let selected = Smf.linkedSignal(&env, Signal.asReadonly(&options), fn(opts: Array[Str], _prev: Option[Linked.Previous[Array[Str], Str]]) -> Str {
    opts[0]
  })

let first = Linked.get(&selected) // "Standard"
Linked.set(&selected, "Express")
let manual = Linked.get(&selected) // "Express"
Signal.set(&options, ["Overnight", "Priority"])
let reset = Linked.get(&selected) // "Overnight"
```

## Equality and versions

Like a computed value, a linked signal has a version and a comparator. Use `Linked.createWith` to supply a comparator, which takes the held value and the new value. When the comparator reports them equal, the version is kept, so consumers that check versions skip their work. The default comparator is structural equality.

`Linked.version` returns the version. It resolves a pending reset before answering, so the number reflects the source as it is now.

## Read-only views

`Linked.asReadonly` returns a `Signal[T]` view. Pass it to code that should observe the selection without being able to change it. The view reads through the linked signal, so resets and local writes are both visible to the reader.

## Behaviour details

- A `Linked.set` with an equal value returns before any state changes, so no version moves and no effect is notified.
- If the source changes twice before anyone reads the linked signal, the compute function runs once on the next read, with the latest source value.
- A `Linked.set` made before the first read still resolves the derivation first, so the first held value and its version are correct.
- On the first computation the previous pair is `None`. On later computations it holds the previous source and the previous held value, which may include a local write.
- `Linked.update` reads the current value with `peek` and then stores the transformed result, so it does not record a dependency on its own.

## Functions

| Function | Purpose |
|---|---|
| `Smf.linkedSignal(&env, source, compute)` | Create a linked signal with structural equality |
| `Linked.create(&rt, source, compute)` | Create a linked signal from a runtime, with structural equality |
| `Linked.createWith(&rt, source, compute, equal)` | Create a linked signal with a custom comparator |
| `Linked.get(&linked)` | Read the value, resolving any reset, and record the dependency |
| `Linked.peek(&linked)` | Read the value, resolving any reset, without recording a dependency |
| `Linked.set(&linked, next)` | Hold a local value until the source changes again |
| `Linked.update(&linked, transform)` | Transform the current value and hold the result locally |
| `Linked.version(&linked)` | Read the version after resolving any pending reset |
| `Linked.asReadonly(&linked)` | Expose a read-only `Signal[T]` view |

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| A local write disappears after the source changes | The source changed, so the next read recomputes from the compute function | This is the intended reset. Keep state that must survive source changes in a writable signal |
| The compute function appears to run at the wrong time | It runs on the read after a source change, not at the write | Keep the compute function pure and move side effects out of it |
| Passing the source fails to type-check | A writable signal was passed where a read-only `Signal[T]` is expected | Wrap it with `Signal.asReadonly(&options)` |
| The previous pair is `None` in the compute function | This is the first computation | Handle the `None` case, as the helper above does |
| A version check reports an old value | The source's version was checked, and it moves at the write, not at the read | Call `Linked.version` on the linked signal instead |

## Common mistakes

- **Expecting a local write to survive a source change.** A source change resets the linked value on the next read. Put state that must survive source changes into a writable signal instead.
- **Reading the previous value on the first run.** The previous pair is `None` until the linked signal has computed at least once. Always handle the `None` case.
- **Passing a writable signal as the source.** The source is a read-only `Signal[T]`. Wrap a writable signal with `Signal.asReadonly` before passing it.
- **Impure compute functions.** The compute function can run at any read after a source change. Keep it pure, and derive everything from its arguments.
- **Using a linked signal for a value that is always derived.** If no local writes are ever needed, use a computed value. It is simpler and has fewer states to reason about.
- **Checking the source's version to detect a reset.** `Signal.signalVersion` on the source advances at the write, but the linked value only changes on the next read. Use `Linked.version` on the linked signal to see the value that is current now.

## Next steps

- [Signals overview](../signals.md) introduces the primitives and how they relate.
- [Lazy computed signals](computed.md) covers derived values that cannot be written locally.
- [Effects and untracked reads](effects.md) covers how effects react to linked selections.
- [Keyed tracking and pure pipes](track-and-pipes.md) covers list diffs that often feed a linked selection.
