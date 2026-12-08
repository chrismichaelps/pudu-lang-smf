---
type: module
path: "@root/src/PuduLangSmf/App/Application.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.App.Application]
---

# PuduLangSmf.App.Application

## Purpose

boots an application from a config: its environment injector, startup initializers run as pending work, render hooks, and error handler, all torn down together

## Interface

### Signatures

```pudu
export type Initializer = Thunk[Result[(), Str]]
export type AppConfig
export type ApplicationRef
export trait Configuring
export fn config(name: Str) -> AppConfig
export fn bootstrap(setup: &AppConfig) -> Result[ApplicationRef, Array[ErrorHandler.ErrorReport]]
export fn tick(app: &ApplicationRef) -> Int
export fn ticks(app: &ApplicationRef) -> Int
export fn isStable(app: &ApplicationRef) -> Bool
export fn destroy(app: &ApplicationRef) -> ()
export fn isDestroyed(app: &ApplicationRef) -> Bool
```

## Algorithm

`config` starts an `AppConfig` with no providers, initializers, or sink. The `Configuring` trait chain adds to it one call per concern: `provide` adds a root provider binding, `initializer` adds startup work, `onError` sets the sink that receives every reported error, and `merge` appends another config's providers and initializers, letting the other config's sink win when it has one.

`bootstrap` builds the root environment injector from the providers, then runs each initializer in the order it was added, through `PendingTasks.run`. While an initializer runs its task is open, so `isStable` is false and the count signal shows the boot as pending work. A failing initializer is reported to the handler under the source `initializer N`, where N is its position. The boot then stops: the injector is destroyed, and the reports gathered so far are returned as `Err`, so later initializers never run. On success a teardown hook is attached to the injector's destroy reference, and destroying the injector marks the application as torn down.

`tick` runs one render pass. Under the state lock it checks the torn-down flag, counts the tick, and only then flushes the after-render hooks. A torn-down application counts nothing and returns `0`. `ticks` and `isStable` read the lifecycle, `destroy` tears the application down, and `isDestroyed` reports whether that has happened. Destroying twice is a no-op.

## Negative Logic (Prohibited Paths)

- Never tick an application whose bootstrap failed; a failed boot returns reports, not a reference that can be ticked.
- Never run initializers out of order, in parallel, or after a failed one, because a later initializer may depend on the work of an earlier one.
- Never use an application after `destroy`; boot a new one from the same config instead.
- Never read or write the state cell directly; go through `tick`, `ticks`, `isDestroyed`, and `destroy`.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why run initializers through PendingTasks?
  **A:** So that `isStable` is false while they run, and the count signal shows the boot as pending work to any reader that tracks it.
- **Q:** Why stop at the first failing initializer and destroy the injector?
  **A:** Later initializers may rely on the work of earlier ones, so none run after a failure. A half-booted application must not keep its providers alive, so the injector is destroyed. `bootstrap` returns the reports instead of a reference, so a broken application can never be ticked. _Rejected:_ running every initializer and collecting every error.
- **Q:** Why is the configuration a trait chain?
  **A:** The config reads flat, one call per concern, and each call returns the config so the chain stays a sequence of statements. _Rejected:_ nested builder combinators, which force the reader to match parentheses to see what is added.
- **Q:** Why does tick return the flush count, and 0 once destroyed?
  **A:** A destroyed application runs no hooks, so it counts none. The returned count makes a tick observable to a caller and to tests.

## Related

- [[src/PuduLangSmf/App/PendingTasks]] — registry of open initializer tasks and the count signal.
- [[src/PuduLangSmf/App/RenderHooks]] — after-render hooks drained by each tick.
- [[src/PuduLangSmf/App/ErrorHandler]] — central handler every initializer failure is reported to.
- [[src/PuduLangSmf/Core/DestroyRef]] — teardown registry that destroying the injector runs.
- [[src/PuduLangSmf/App/_MOC]] — the App layer catalogue.

## Referenced by
[[src/tools/Smf/Project]]
[[src/PuduLangSmf/App/_MOC]]
[[src/PuduLangSmf/App/ErrorHandler]]
[[src/PuduLangSmf/App/PendingTasks]]
[[src/PuduLangSmf/App/RenderHooks]]
[[src/examples/AppLifecycle]]
