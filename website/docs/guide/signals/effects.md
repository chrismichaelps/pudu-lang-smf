---
title: Effects & Untracked Reads
description: Run side effects after signal writes, with cleanup callbacks, untracked reads, batching, and teardown through the injector's DestroyRef.
---

An effect is a function that performs a side effect, such as logging, saving to storage, or updating a DOM node, and that runs again whenever a signal it read changes. Use effects at the edge of the reactive graph, where state meets the outside world. Derived values belong in computed values, not in effects.

## Creating an effect

Create an effect with `Smf.effect`. It takes the environment and a runner function. The runner receives one argument, `onCleanup`, which registers a callback to run before the next execution and when the effect is destroyed.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Core.Callback {Callback, CallbackOf}
import PuduLangSmf.Signals.Signal as Signal
import Std.Sync as Sync

let env = Smf.createEnvironment("panel", [])
let count = Smf.signal(&env, 1)
let lastSeen = Sync.cell(0)

let eff = Smf.effect(&env, fn(onCleanup: CallbackOf[Callback]) -> () {
  let current = Signal.get(&count)
  let _ = Sync.set(&lastSeen, current)
  onCleanup(fn() -> () { let _ = Sync.set(&lastSeen, 0) })
})
```

The effect runs once immediately, which captures `count` as a dependency. A later `Signal.set(&count, 2)` reruns it before the `set` call returns. Every run is counted, and `Effect.runCount` reports the total.

## When effects run

Effects are scheduled by the runtime. A write that changes a signal marks the runtime dirty and runs every effect that is due, in creation order, before the write returns. Writes that leave a value unchanged do not mark anything, so effects do not run.

You do not need to call anything to make an effect update. `Effect.sync` exists for code that holds the schedule, such as a test bed. In normal code it is not needed.

If an effect writes a signal that another effect reads, the second effect is run in the same settle. A downstream effect therefore sees the upstream effect's result before the original write returns. The runtime keeps running passes until nothing is dirty, but it stops after 100 passes (`MAX_EFFECT_PASSES`). An effect that writes the signal it reads will therefore run a bounded number of times rather than looping forever.

```pudu
let source = Smf.signal(&env, 1)
let doubled = Smf.signal(&env, 2)

let _ = Smf.effect(&env, fn(_onCleanup: CallbackOf[Callback]) -> () {
  Signal.set(&doubled, Signal.get(&source) * 2)
})
```

After `Signal.set(&source, 3)`, `doubled` holds 6, and any effect that reads `doubled` has already run for that value.

## Cleanup callbacks

Cleanup protects against leaks. A subscription, timer, or listener opened in one run should be released before the next run opens another. Register the release with `onCleanup`:

```pudu
let eff = Smf.effect(&env, fn(onCleanup: CallbackOf[Callback]) -> () {
  let current = Signal.get(&count)
  let handle = openSubscription(current)
  onCleanup(fn() -> () { closeSubscription(handle) })
})
```

The timing is fixed:

1. Before every re-run, the cleanup registered by the previous run executes.
2. When the effect is destroyed, the most recent cleanup executes.

Register at most one cleanup per run. Each call to `onCleanup` replaces the callback registered earlier in the same run, so only the last one is kept. If a run needs several releases, combine them into one callback.

## Untracked reads

Some values should be read by an effect without causing it to rerun. Wrap those reads in `Smf.untracked`. The function returns its result, and no signal read inside it is recorded as a dependency.

```pudu
let threshold = Smf.signal(&env, 100)

let eff = Smf.effect(&env, fn(_onCleanup: CallbackOf[Callback]) -> () {
  let current = Signal.get(&count)
  let limit = Smf.untracked(&env, fn() -> Int { Signal.get(&threshold) })
  if current > limit {
    let _ = Sync.set(&lastSeen, current)
  }
})
```

Here the effect reruns when `count` changes, but a change to `threshold` does not rerun it. The effect still reads the newest threshold each time it runs. `Smf.untracked` does not reset anything, and it does not make the read stale.

Use `Smf.untracked` for configuration that should be read at run time, for values that would cause a loop if tracked, and for reads that are only logged.

## Batching writes

When one user action changes several signals, each write would normally rerun the effects separately. Group them with `Smf.batch`. Effects are held while the batch runs, and each effect runs once after the outermost batch returns. Nested batches are merged into the outermost one.

```pudu
let first = Smf.signal(&env, "Ada")
let last = Smf.signal(&env, "Lovelace")

Smf.batch(&env, fn() -> () {
  Signal.set(&first, "Grace")
  Signal.set(&last, "Hopper")
})
```

The effect that reads both names runs once after the batch, and it sees both new values.

## Destroying effects

An effect stops when it is destroyed. There are three ways this happens:

- `Effect.destroy(&eff)` destroys one effect. It runs the last cleanup, removes the effect from the schedule, and prevents future runs.
- `Injector.destroy(&env)` destroys the environment. Effects created with `Smf.effect` are bound to the environment's `DestroyRef`, so they are destroyed with it.
- Effects created with `Effect.create` have no owner. Their caller must call `Effect.destroy` when they are no longer needed.

After destruction, `Effect.isDestroyed(&eff)` returns `true`. A destroyed effect does not run again, even if a signal it read changes.

```pudu
import PuduLangSmf.Di.Injector as Injector

Effect.destroy(&eff)
let gone = Effect.isDestroyed(&eff) // true
Injector.destroy(&env)
```

## Testing effects

A test bed creates an environment whose schedule is held. Writes mark effects as stale but do not run them. The test decides when they run by calling `TestBed.flush`, which synchronizes every effect registered with `TestBed.trackEffect` and returns how many re-ran. Create the test bed with `Smf.testBed`.

```pudu
import PuduLangSmf.Signals.Effect as Effect
import PuduLangSmf.Testing.TestBed as TestBed

let bed = Smf.testBed("panel", [])
let count = Smf.signal(&bed.env, 1)
let eff = Smf.effect(&bed.env, fn(_onCleanup: CallbackOf[Callback]) -> () {
  let _ = Signal.get(&count)
})
let tracked = TestBed.trackEffect(&bed, eff)

Signal.set(&count, 2)
let runsBeforeFlush = Effect.runCount(&eff) // 1, the effect has not run yet
let reran = TestBed.flush(&tracked) // 1
let runsAfterFlush = Effect.runCount(&eff) // 2
```

`TestBed.trackEffect` returns a copy of the test bed with the effect added, so use the returned value. Effects that are not tracked are not run by `flush`.

## Functions

| Function | Purpose |
|---|---|
| `Smf.effect(&env, runner)` | Create an effect bound to the environment's `DestroyRef` |
| `Effect.create(&rt, runner)` | Create an effect with no owner, which the caller must destroy |
| `Effect.createIn(&rt, &ref, runner)` | Create an effect bound to a given `DestroyRef` |
| `Effect.sync(&eff)` | Rerun the effect if a dependency changed, reporting whether it ran |
| `Effect.destroy(&eff)` | Run the last cleanup, unschedule the effect, and prevent further runs |
| `Effect.isDestroyed(&eff)` | Whether the effect has been destroyed |
| `Effect.runCount(&eff)` | The number of times the effect has run |
| `Smf.untracked(&env, action)` | Run `action` without recording any dependency |
| `Smf.batch(&env, action)` | Hold effects during `action` and run them once after it |
| `Smf.testBed(name, providers)` | Create a test bed whose effects run only on `flush` |
| `TestBed.trackEffect(&bed, eff)` | Register an effect with a test bed |
| `TestBed.flush(&bed)` | Synchronize tracked effects and return how many re-ran |

## Common mistakes

- **Putting derived state in an effect.** An effect that computes a value and stores it in a signal duplicates a computed value. Use `Smf.computed` for the value and read it from the effect.
- **Several cleanups in one run.** Only the last `onCleanup` registration is kept. Combine the releases into a single callback.
- **Expecting an untracked read to update.** `Smf.untracked` only excludes the read from dependencies. The effect still sees the current value on each run, and it reruns only for tracked changes.
- **Writing a signal the same effect reads.** Each write reruns the effect, which writes again. The pass limit stops the loop, but the result is rarely what you wanted. Keep such writes out of effects, or make them converge so the value stops changing.
- **Forgetting to destroy unowned effects.** An effect created with `Effect.create` keeps running until its caller destroys it. Prefer `Smf.effect` so the environment owns it.
- **Asserting effect output right after a batch in a test bed.** In a test bed, effects wait for `flush`. Call `TestBed.flush` before reading what an effect produced.

## Next steps

- [Signals overview](../signals.md) introduces writable signals, computed values, and bindings.
- [Lazy computed signals](computed.md) covers the values effects should read instead of recomputing.
- [Writable LinkedSignal](linked.md) covers local state that resets when its source changes.
- [Keyed tracking and pure pipes](track-and-pipes.md) covers list reconciliation and memoized transforms.
- [Testing](../testing.md) describes the test bed in the context of the wider test suite.
