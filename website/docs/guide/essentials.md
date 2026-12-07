---
title: Essentials
description: A guided tour that builds one small feature end to end, from an environment and signals to a rendered component and a unit test.
---

> [!TIP]
> New to the reactive model? Read [Installation](installation.md) first to set up a project, then skim [Signals and reactivity](signals.md) before you start this tour. Each step below links to the page that covers its topic in depth.

This tour builds a small cart summary. It uses one environment, two writable signals, one computed total, one effect, one component, a rendered HTML string, and a test. By the end you will have touched every core piece of the library once, and you will know where to go next for each one.

The feature has one rule: the total is the quantity times the unit price, and the summary component shows that total. Everything else follows from that rule.

## Step 1: Create an environment

Every signal, computed value, effect, and component belongs to an environment. `Smf.createEnvironment` builds the injector and the reactive runtime that the environment owns. Its arguments are a name and a list of providers. The cart needs no providers yet, so the list is empty.

```pudu
import PuduLangSmf as Smf

let env = Smf.createEnvironment("cart", [])
```

The environment is the unit you destroy when you are finished. Its signals, effects, and mounted components are torn down with it. See [Dependency injection](di.md) for providers, tokens, and child injectors.

## Step 2: Create writable signals

A writable signal holds one typed value. `Smf.signal` creates one inside an environment. Reads and writes go through the `Signal` module.

```pudu
import PuduLangSmf.Signals.Signal as Signal

let qty = Smf.signal(&env, 1)
let price = Smf.signal(&env, 250)

Signal.set(&qty, 3)
```

`Signal.set` replaces the value. A write that produces an equal value does nothing, so effects that read the signal are not rerun. `Signal.update` transforms the current value in one step, and `Signal.peek` reads without recording a dependency. The full behaviour is on the [signals](signals.md) page.

## Step 3: Derive a computed value

A computed value derives its result from other signals. You do not list the dependencies. Any signal read with `Signal.get` inside the derivation is recorded automatically.

```pudu
import PuduLangSmf.Signals.Computed as Computed

let total = Smf.computed(&env, fn() -> Int {
  Signal.get(&qty) * Signal.get(&price)
})

let amount = Computed.get(&total) // 750
```

The derivation runs lazily. It runs when someone reads the value, and it is skipped when none of its inputs have changed since the last read. Read the caching and cycle rules on the [computed values](signals/computed.md) page.

## Step 4: Run an effect

An effect runs a side effect and reruns it after a write to any signal it read. The cart keeps the last total it saw in a cell, which is a simple shared place for a value the test can inspect.

```pudu
import PuduLangSmf.Core.Callback {Callback, CallbackOf}
import Std.Sync as Sync

let lastTotal: Sync.Cell[Int] = Sync.cell(0)

let eff = Smf.effect(&env, fn(onCleanup: CallbackOf[Callback]) -> () {
  let _ = Sync.set(&lastTotal, Computed.get(&total))
})
```

The effect runs once when it is created, so `lastTotal` holds `750` straight away. The runner receives an `onCleanup` callback, which you call to register teardown work. The cleanup timing, batching, and untracked reads are on the [effects](signals/effects.md) page.

> [!NOTE]
> Reading a computed value inside an effect records a dependency on the computed value. The effect then reruns when any signal behind that total changes.

## Step 5: Build a component

A component is a `Component.Spec` record. `Component.define` creates one from a selector and a template. The template receives a context and returns an HTML node. Slots let a parent supply content, and `Component.project` shows the parent's content or a fallback.

```pudu
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H

let summarySpec = Component.define("cart-summary", fn(ctx: &Component.Context) -> H.Node {
  H.section().holding([
    H.h2().says("Order total"),
    Component.project(ctx, "default", H.p().says("No amount yet."))
  ])
})
```

An input is declared on the environment with `Smf.input`. The parent binds a value with `Binding.bindInput` and reads it with `Binding.readInput`, which returns a `Result`. The component itself receives the value through its projected slot, which keeps the template free of signal reads.

```pudu
import PuduLangSmf.Signals.Binding as Binding
import Std.Result as Result

let label = Smf.input(&env, "label", "Order total")
Binding.bindInput(&label, "Order total")
let heading = Result.unwrapOr(Binding.readInput(&label), "Order total")

let summary = Smf.mountComponent(&env, &summarySpec, mapOf([
  ("default", H.p().says(heading + ": " + show(Computed.get(&total))))
]))
```

`Smf.mountComponent` runs the lifecycle hooks, renders the template with the slots, and returns a `ComponentRef`. Selectors, inputs, outputs, and styles are covered in [components](components.md) and the pages under [components](components/index.md).

## Step 6: Render to HTML

`Component.html` renders a mounted component to an HTML string. Use it to inspect output in a test, or embed `summary.node` in a larger page tree.

```pudu
import PuduLangSmf.Web.Component as Component

let html = Component.html(&summary)
// html contains: <section data-smf-component="cart-summary"> ... 750 ...
```

The rendered host element carries a `data-smf-component` attribute that names its selector. To render a whole page with the shared layout, pass the component node to `Smf.appPage`. The [rendering and hydration](rendering.md) page explains that flow and how signal values reach the browser.

## Step 7: Test the feature

`Smf.testBed` creates an isolated environment for tests. Its tracked effects wait until you call `TestBed.flush`, so every assertion sees a deterministic state. `TestBed.flush` returns how many tracked effects reran.

```pudu
import PuduLangSmf.Core.Callback {Callback, CallbackOf}
import PuduLangSmf.Signals.Signal as Signal
import PuduLangSmf.Signals.Computed as Computed
import PuduLangSmf.Testing.TestBed as TestBed
import Std.Result as Result
import Std.Sync as Sync
import Std.Test as Test

var bed = Smf.testBed("cart", [])
let bedQty = Smf.signal(&bed.env, 1)
let bedPrice = Smf.signal(&bed.env, 250)
let bedTotal = Smf.computed(&bed.env, fn() -> Int {
  Signal.get(&bedQty) * Signal.get(&bedPrice)
})
let bedSeen: Sync.Cell[Int] = Sync.cell(0)
let bedEff = Smf.effect(&bed.env, fn(onCleanup: CallbackOf[Callback]) -> () {
  let _ = Sync.set(&bedSeen, Computed.get(&bedTotal))
})

bed = TestBed.trackEffect(&bed, bedEff)
Signal.set(&bedQty, 3)
let reran = TestBed.flush(&bed)

let checks = Test.suite("Cart", &[
  Test.that("the effect reran once after the quantity changed", reran == 1),
  Test.that("the total reflects three units", Result.unwrapOr(Sync.get(&bedSeen), 0) == 750)
])

TestBed.destroy(&bed)
```

Run the test module with `pudu test`, passing the path to the file. The test bed also resolves providers and mounts components, so one test can cover the whole feature. The full set of helpers, including overrides for injected values, is on the [testing](testing.md) page.

> [!WARNING]
> Always call `TestBed.destroy` or `Injector.destroy` when a test finishes. Scoped resources and effects stay alive until the environment is destroyed.

## Where the pieces live

| Step | Topic | Source module |
|------|-------|---------------|
| 1 | Environment | `PuduLangSmf` (the facade) |
| 2 | Writable signals | `PuduLangSmf.Signals.Signal` |
| 3 | Computed values | `PuduLangSmf.Signals.Computed` |
| 4 | Effects | `PuduLangSmf.Signals.Effect` |
| 5 | Components and inputs | `PuduLangSmf.Web.Component`, `PuduLangSmf.Signals.Binding` |
| 6 | Rendering | `PuduLangSmf.Web.Component`, `PuduLangSmf.Web.Hydration` |
| 7 | Testing | `PuduLangSmf.Testing.TestBed` |

The repository's `examples/ReactiveApp.pudu` file combines the same primitives with a store, a resource, a form, and the state inspector. Read it once you are comfortable with this tour.

## Next steps

- [Signals and reactivity](signals.md) covers writes, equality, and batching in depth.
- [Lazy computed values](signals/computed.md) explains caching and cycle detection.
- [Effects and untracked reads](signals/effects.md) explains cleanup and effect timing.
- [Components](components.md) covers selectors, inputs, outputs, and lifecycle hooks.
- [Rendering and hydration](rendering.md) explains server rendering and the browser bridge.
- [Testing](testing.md) covers the test bed and deterministic effect flushing.
- [Dependency injection](di.md) covers providers, tokens, and child injectors.
- [Configurations](../reference/configurations.md) lists the keys in `pudu.toml`.
