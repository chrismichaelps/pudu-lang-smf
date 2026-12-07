---
title: Performance & SSR
description: How the reactive engine tracks reads and writes, how effects settle, what server rendering and hydration cost, and how to measure them.
---

## Where the cost goes

A Pudu SMF page has four kinds of work that can grow with the size of an application. Reactive reads decide which computed values and effects are stale. Writes decide how many effects run. Route activation decides how many injectors and resolvers run on each navigation. Server rendering and hydration decide how much markup and state cross the network. The engine keeps each of these bounded, and this page explains what each bound is and how to measure it.

Most of the numbers here come from the design, not from a benchmark. The only timing figures in this page are the interpreter figures recorded in the changelog, and they describe the interpreter, not the native build.

## Reads and dependency capture

When a computed value or an effect reads a signal, the runtime records the read as a dependency of the value that is running. `Epoch.recordRead` keeps those dependencies in a set per capture frame, so reading the same signal many times in one computation records it once. The set avoids scanning a list of dependencies on every read, which matters for computed values that read many inputs.

Reads outside a tracked computation record nothing. `untracked` runs a block with capture turned off, which is useful when an effect needs a value without subscribing to it.

```pudu
let total = Smf.computed(&env, fn() -> Int {
  Smf.untracked(&env, fn() -> Int { Signal.get(&debugFlag) })
  Signal.get(&price) * Signal.get(&quantity)
})
```

Only `price` and `quantity` are tracked here. Changing `debugFlag` does not mark `total` as stale.

## Lazy computed values

A `Computed[T]` does no work when a dependency changes. It records the version of each dependency it last read. When the value is read, the computed checks whether any recorded dependency has a newer version than the one it saw. If none has, the cached value is returned. If one has, the computed runs its function again.

A write that does not change a value does not advance its version. `Signal.set` and `Signal.update` announce a change only when the new value differs from the old one, so writing the same value again does not cause work downstream.

```pudu
Signal.set(&status, "ready")
Signal.set(&status, "ready")
```

The second write is a no-op for every computed and effect that reads `status`.

## Effects and batching

An effect runs its body after each write that changes a signal it has read. Effects run in creation order, after the signal lock is released, so an effect can read and write signals without deadlocking.

Several writes often belong together. `Smf.batch` holds effects while its action writes, then runs each stale effect once after the outermost batch.

```pudu
Smf.batch(&env, fn() -> () {
  Signal.set(&firstName, "Ada")
  Signal.set(&lastName, "Lovelace")
})
```

An effect that writes a signal it also reads would run forever. The scheduler stops after `Limits.MAX_EFFECT_PASSES` (100) passes in one settle. The effect resumes on the next write, so a loop of this kind shows up as a bounded number of runs rather than a hang. Avoid it in the first place by writing to a different signal or by checking the value before writing.

> [!TIP]
> Use `Smf.batch` for any group of writes that a single user action causes. Effects then run once for the group, not once per write.

## Route activation

Each activated route level gets one child injector, so a navigation that keeps the parent levels does not rebuild them. Only the levels that changed are left, and their injectors are destroyed. The leaving level's stop token fires, so in-flight work for that level can stop early.

Two things keep activation cheap. Shared levels are not re-entered, so their resolvers do not run again. Lazy children are built once, on the first match, and cached. Resolvers for one level run concurrently when there are two or more, so the slowest resolver sets the cost, not the sum.

```pudu
let docs = Route.lazy("/docs", "Docs", shell, fn() -> Array[Route.Route] {
  buildDocRoutes()
})
```

For slow loads, use `Router.navigateAsync` so the caller stays responsive, and check `Cancel.stopped` in long resolvers so superseded work stops. See [Routing](routing.md) for the navigation lifecycle.

## Deferred blocks

A deferred block ships a placeholder in the first render and carries its content in an inert `<template>`. The browser reveals the content only when the block's trigger fires, such as entering the viewport. First paint therefore includes the placeholder and not the block's content. See [Templates](templates.md) for the trigger kinds and the markup.

## Isolated server runtimes

Every `Injector` owns one `Epoch.Runtime`. A server that builds one environment per request gives each render its own reactive graph, so two concurrent renders never read each other's signals. Sharing one environment across requests would let them share state, so keep the environment per request.

Concurrent writes to the same signal are safe. `Signal.set` and `Signal.update` are atomic for each signal, and epoch counters advance with one atomic add. This matters for background work that writes results while the main thread reads them.

## Hydration payloads

`Hydration.encodeSnapshot` serializes signal entries as deterministic JSON. The payload holds the current epoch and, for each entry, its name, kind, string value, and version. `Hydration.stateScript` wraps the payload in a `<script type="application/json" data-smf-state="true">` element and escapes `<`, `>`, U+2028, and U+2029 so the payload stays inside its tag. See [Security](security.md) for the escape rules.

The payload is only as large as the entries you pass. Serialize the signals a page needs, not every signal in the environment.

```pudu
let entries = Hydration.fromPairs(&env.rt, "state", &snapshotPairs)
let script = Hydration.stateScript(&env.rt, &entries)
```

Values are strings. Convert numbers and records to text before they enter the payload, and keep the number of entries to what the page reads.

## Benchmarks

`bench/ReactiveBench.pudu` measures four reactive workloads. Run it with `pudu run bench/ReactiveBench.pudu`. The workloads are a signal write followed by a read, a write followed by a pull through a 32-deep computed chain, a write followed by a pull through a 32-wide fan, and a read of a cached chain.

The changelog records these interpreter figures from the development machine:

| Workload | Interpreted time |
| --- | --- |
| Signal write and read | about 107 µs |
| 32-deep chain, write then pull | about 3.9 ms |
| 32-wide fan, write then pull | about 2.9 ms |
| Cached chain read | about 27 µs |

> [!NOTE]
> These are interpreter figures from one development machine. They are not native timings, and the numbers will change with the machine. Compare runs on one machine, and do not quote the figures as native timings.

When you change the reactive engine, run the benchmark before and after the change, and record both results. A change that reduces the cached read time while increasing the write time may still be a regression for a page that writes often.

## Built-in state inspector

`Smf.inspectorPage(title, lead, &inj, &entries)` renders a standalone HTML page that shows the signals and the injector layers of an environment. It is marked `@unstable("inspector")`, so its signature may change before it is stable. Use it during development to see which signals a page holds and how many entries it serializes.

```pudu
let html = Smf.inspectorPage("Debug", "Live state", &env, &entries)
```

The page is generated server-side, and its styles come from `Std.Web.Style`. Do not ship it to production without deciding who should see the signal values it prints.

## Measuring a change

Use this order when a page feels slow.

1. Count the signals each effect reads with the inspector, and look for effects that read more than they need.
2. Wrap groups of writes in `Smf.batch` and count the effect runs in a test with `TestBed.flush`.
3. Time the route resolvers with `Router.navigateAsync`, and check which level takes the longest.
4. Measure the hydration payload size and remove entries the page does not read.
5. Run the reactive benchmark on the same machine before and after a change.

Measure at the optimization level you ship. Timings from an unoptimized or interpreted build can point at the wrong bottleneck.

## Common mistakes

- **Reading signals in a computed that does not need them.** Each read adds a dependency, so an unneeded read makes the value stale more often. Use `Smf.untracked` for reads that should not subscribe.
- **Writing the same value repeatedly in a loop.** A write with an equal value does not announce, but the loop still costs time. Check first.
- **Writing without batching.** Several writes from one action run each effect several times. Wrap them in `Smf.batch`.
- **Writing a signal that the same effect reads.** The effect runs again after its own write, up to `MAX_EFFECT_PASSES`. Break the cycle.
- **Building every route's children eagerly.** Use `Route.lazy` for large sections of the table that most visitors never reach.
- **Serializing every signal.** Hydration payloads grow with their entries. Pass only what the page reads.
- **Quoting interpreter timings as native speed.** The changelog figures are interpreter figures. Say so wherever they appear.

## Functions and types

| Name | Module | Purpose |
| --- | --- | --- |
| `Smf.computed` | root facade | Creates a lazily memoized computed value. |
| `Smf.batch` | root facade | Holds effects during a group of writes, then runs each stale effect once. |
| `Smf.untracked` | root facade | Runs a block without recording its reads as dependencies. |
| `Epoch.recordRead` | `Core.Epoch` | Records a signal read in the current capture frame, once per signal. |
| `Schedule.batch` | `Core.Schedule` | Runs a batch of writes against a runtime, with effects held until the end. |
| `Hydration.fromPairs` | `Web.Hydration` | Creates readable signals from `(name, value)` pairs. |
| `Hydration.encodeSnapshot` | `Web.Hydration` | Serializes entries and the epoch as deterministic JSON. |
| `Hydration.stateScript` | `Web.Hydration` | Renders the escaped state script element. |
| `Smf.inspectorPage` | root facade | Renders the state inspector page (`@unstable("inspector")`). |
| `Limits.MAX_EFFECT_PASSES` | `Constants.Limits` | Bounds the effect passes in one settle (100). |
| `Limits.MAX_ROUTE_DEPTH` | `Constants.Limits` | Bounds route nesting that a navigation follows (16). |

## Next steps

- [Templates](templates.md) for deferred blocks that delay work until they are needed.
- [Routing](routing.md) for route activation, lazy children, and cancellation.
- [Signals](signals.md) for the signal and computed APIs used throughout this page.
- [Testing](testing.md) for counting effect runs with `TestBed`.
