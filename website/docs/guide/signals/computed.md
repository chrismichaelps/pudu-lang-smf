---
title: Lazy Computed Signals
description: Derive memoized values from signals with automatic dependency capture, lazy evaluation, equality checks, and cycle detection.
---

> [!TIP]
> Read [Signals overview](../signals.md) first. This page assumes you know how `Signal.get` and `Signal.set` record and publish changes.

A computed value is a read-only signal whose value comes from a derivation function. You write the derivation once, and the runtime works out what it depends on, caches the result, and recomputes only when one of those dependencies has changed.

Computed values are the right tool for anything that is calculated from other state: totals, filtered lists, formatted labels, and flags. Keeping such values derived, rather than storing copies that you update by hand, removes a whole class of stale-state bugs.

## Creating a computed value

Create a computed value with `Smf.computed`. It takes the environment and a derivation function with no arguments. The function returns the derived value.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Computed as Computed
import PuduLangSmf.Signals.Signal as Signal

let env = Smf.createEnvironment("cart", [])
let price = Smf.signal(&env, 100)
let qty = Smf.signal(&env, 2)
let subtotal = Smf.computed(&env, fn() -> Int {
  Signal.get(&price) * Signal.get(&qty)
})

let amount = Computed.get(&subtotal) // 200
```

The derivation does not list its inputs. Each `Signal.get` inside it records the signal as a dependency. Each `Computed.get` inside it records the other computed value as a dependency. The set of dependencies can change between runs, because the runtime records only the reads that actually happened in the latest evaluation.

The derivation should be pure. Read signals and other computed values, then return a value. Do not write signals from inside it.

## How it works

The runtime keeps a small cache for each computed value. The cache holds whether a value exists yet, the value itself, a version number, the epoch of the last check, and a list of dependency stamps. Each stamp pairs a producer with the version it had when the derivation read it.

1. When the value is first read, the cache is empty, so the derivation runs. While it runs, every signal or computed value it reads is captured as a producer.
2. After the run, the runtime reads the current version of each captured producer and stores those versions as stamps next to the new value.
3. If an earlier value existed and the equality check says the new value is equal, the version is kept. Otherwise the version becomes the current global epoch. Consumers that compare versions then see a real change only when the version moved.
4. On a later read, if no write has happened since the last clean check, the cached value is returned without any comparison.
5. Otherwise each stamp is compared with its producer's current version. The first mismatch triggers a new run. If every stamp still matches, the cached value is returned.

A derivation that reads no producers has no stamps, so it never reruns after its first evaluation. That is correct for constant results, and a common surprise when the derivation was meant to read a signal but used a plain captured value instead.

## When values recompute

A computed value is lazy. Writing a signal does not run any derivation. The derivation runs the next time someone reads the computed value, and only if it is needed.

When the computed value is read, the runtime checks its cache in this order:

1. If it has never been evaluated, it runs the derivation.
2. If no write has happened since the last clean check, it returns the cached value.
3. Otherwise it compares the version of every recorded dependency with the version it saw last time. If any version changed, it runs the derivation again. If none changed, it returns the cached value.

This means a chain of computed values is evaluated from the bottom up, only along the path that was actually read.

```pudu
import Std.Result as Result
import Std.Sync as Sync

let evaluations = Sync.counter(0)
let doubled = Smf.computed(&env, fn() -> Int {
  let _ = Sync.increment(&evaluations, 1)
  Signal.get(&qty) * 2
})

let a = Computed.get(&doubled)
let b = Computed.get(&doubled) // served from the cache, no second evaluation
Signal.set(&qty, 5)
let c = Computed.get(&doubled) // dependency changed, derivation runs again
let runs = Result.unwrapOr(Sync.count(&evaluations), 0) // 2
```

## Worked example: a diamond

Two derived values share one source, and a third value depends on both. The derivation of the third value runs once per real change, even though it is reached through two branches. This is the pattern exercised by the signals test suite.

```pudu
import Std.Result as Result
import Std.Sync as Sync
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Computed as Computed
import PuduLangSmf.Signals.Signal as Signal

let env = Smf.createEnvironment("sig-test", [])
let evals = Sync.counter(0)
let base = Smf.signal(&env, 2)
let left = Smf.computed(&env, fn() -> Int { Signal.get(&base) * 10 })
let right = Smf.computed(&env, fn() -> Int { Signal.get(&base) + 1 })
let total = Smf.computed(&env, fn() -> Int {
  let _ = Sync.increment(&evals, 1)

  Computed.get(&left) + Computed.get(&right)
})

let first = Computed.get(&total) // 23, one evaluation
let cached = Computed.get(&total) // 23, no evaluation
Signal.set(&base, 2) // equal write, nothing is recomputed
let same = Computed.get(&total) // 23
Signal.set(&base, 5)
let changed = Computed.get(&total) // 56, the second evaluation
let runs = Result.unwrapOr(Sync.count(&evals), 0) // 2
```

## Equality and versions

Every computed value stores a version. When a recomputation produces a value equal to the previous one, the version stays the same. Consumers that check versions, such as other computed values and effects, then see nothing changed and skip their own work. Use `Computed.version` to read the current version directly.

Equality is structural by default, so `==` decides whether a result is new. A derivation that returns a new but equal value, such as the same list rebuilt from the same items, keeps its version.

```pudu
let parity = Smf.computed(&env, fn() -> Int { Signal.get(&qty) % 2 })
let before = Computed.version(&parity) // qty is 2, so parity is 0
Signal.set(&qty, 4) // still even, parity stays 0
let after = Computed.version(&parity) // equal to before
```

### Custom equality

When structural equality is the wrong test, create the computed value with `Computed.createWith`. The third argument is an `Equality[T]` comparator. It takes two borrowed values and returns whether they count as the same.

```pudu
fn sameBucket(left: &Int, right: &Int) -> Bool {
  *left / 10 == *right / 10
}

let bucket = Computed.createWith(&env.rt, fn() -> Int { Signal.get(&price) }, sameBucket)
```

With this comparator, prices within the same ten-unit bucket keep the same version, so consumers that depend on the bucket do not rerun for small changes. The newest value is still stored and returned on every read. Only the version is affected by the comparator.

Note that `Computed.createWith` takes the runtime, `&env.rt`, not the environment. `Smf.computed` is the shorthand that uses structural equality.

## Chaining derived values

Computed values can depend on other computed values. The runtime evaluates the whole chain on demand and shares each intermediate value between its readers, so a value used on several paths is still computed once per change.

```pudu
let subtotal = Smf.computed(&env, fn() -> Int { Signal.get(&price) * Signal.get(&qty) })
let tax = Smf.computed(&env, fn() -> Int { Computed.get(&subtotal) / 10 })
let total = Smf.computed(&env, fn() -> Int {
  Computed.get(&subtotal) + Computed.get(&tax)
})

let first = Computed.get(&total) // 220
Signal.set(&qty, 3)
let second = Computed.get(&total) // 330
```

`subtotal` feeds both `tax` and `total`. A change to `qty` flows through both branches, and `subtotal` runs once for that change.

## Reading without tracking

`Computed.get` records the computed value as a dependency of whatever is reading it. `Computed.peek` returns the value without that record. Use it when code should see the current value but must not rerun when the value changes.

```pudu
let snapshot = Computed.peek(&total)
```

`Computed.asSignal` returns the computed value as a generic `Signal[T]`, so it can be passed to code that expects a read-only signal. The view reads through the computed value, so reads and version checks behave the same way.

```pudu
let readable = Computed.asSignal(&total)
let value = Signal.read(&readable)
```

## Cycle detection

A computed value that reads itself, directly or through other computed values, cannot produce a result. The runtime detects this when the value is read during its own evaluation and panics with `SMF0100: Cyclic computed signal: computed #<id>. See https://www.pudu-lang-smf.dev/errors/SMF0100`, rather than hanging. Reads of a disposed computed value panic with `SMF0102`, and the error page for that code is linked from the [error reference](../../errors/index.md). Remove the loop by reading only signals that come from outside the cycle.

## Behaviour details

- The first read always runs the derivation, even if nothing has been written since creation.
- `Computed.peek` still brings the value up to date. It runs the same validity check as `get` and only skips recording the dependency.
- `Computed.version` also refreshes the value before it reports the version.
- A custom comparator is consulted only when a recomputation produces a new value. The stored value always becomes the newest result, whatever the comparator says.
- Reading one computed value from inside another records the inner value as a dependency of the outer one, so the outer value is validated against the inner version on later reads.

## Functions

| Function | Purpose |
|---|---|
| `Smf.computed(&env, derive)` | Create a lazy computed value with structural equality |
| `Computed.create(&rt, derive)` | Create a computed value from a runtime, with structural equality |
| `Computed.createWith(&rt, derive, equal)` | Create a computed value with a custom comparator |
| `Computed.get(&comp)` | Read the value and record it as a dependency |
| `Computed.peek(&comp)` | Read the value without recording a dependency |
| `Computed.version(&comp)` | Read the version of the last value-changing evaluation |
| `Computed.asSignal(&comp)` | Expose the computed value as a `Signal[T]` view |

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| The derivation counter does not move after a write | Nothing has read the computed value since the write | Evaluation is lazy. Read the value when you need it |
| An effect does not rerun when the value changes | The value was read with `Computed.peek` | Read it with `Computed.get` inside the effect |
| The value never updates after a write | The derivation reads a plain value captured at creation, so it records no dependency | Read the source through `Signal.get` inside the derivation |
| The runtime reports a cyclic dependency | The value reads itself directly or through a chain of computed values | Break the loop so the cycle reads only outside signals |
| Dependents rerun for a change they should ignore | The default structural comparison sees a real difference | Supply a comparator with `Computed.createWith` |

## Common mistakes

- **Storing a derived value in a signal.** If a value can be computed from other signals, make it a computed value. A copy kept in a signal must be updated by hand, and it will drift.
- **Impure derivations.** A derivation that writes signals or reads the clock makes results hard to predict. Keep the derivation to reads and a return value.
- **Expecting an eager evaluation.** A derivation does not run when its inputs change. It runs when the value is next read. A counter inside the derivation shows this clearly.
- **Using `Computed.peek` for reactive output.** A peek does not record a dependency, so the reader will not rerun when the value changes. Use `Computed.get` inside effects and other computed values.
- **Comparators that hide changes.** A custom comparator that reports equal values as the same keeps old versions. Only use one when consumers should ignore the difference.

## Next steps

- [Signals overview](../signals.md) introduces the full set of primitives.
- [Writable LinkedSignal](linked.md) covers writable state that resets when its source changes.
- [Effects and untracked reads](effects.md) covers side effects that rerun after writes.
- [Keyed tracking and pure pipes](track-and-pipes.md) covers memoized transforms and list diffs.
