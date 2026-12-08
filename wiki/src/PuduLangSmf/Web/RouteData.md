---
type: module
path: "@root/src/PuduLangSmf/Web/RouteData.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.RouteData]
---

# PuduLangSmf.Web.RouteData

## Purpose

runs a route's text resolvers and typed loaders, concurrently when there are two or more, and reports the first failure in declaration order

## Interface

### Signatures

```pudu
export fn resolveAll(matched: &Route.Route, ctx: &Route.RouteContext) -> Result[Route.Params, Str]
export fn provideAll(matched: &Route.Route, ctx: &Route.RouteContext) -> Result[Array[Injector.Provider], Str]
# private (not exported): fn runAll[T](jobs: &Array[Thunk[Result[T, Str]]]) -> Result[Array[T], Str]
```

## Algorithm

`resolveAll` builds one job per text resolver of the matched route, in declaration order. Each job is a thunk over the resolver applied to `ctx`. The jobs run through `runAll`. Every `Ok` value is stored in a `Route.Params` map under its resolver's name, so the route's renderer and its child routes read text data the same way they read path and query values.

`provideAll` builds one job per typed loader in the route's `provides` list, in declaration order. Each job calls a `DataBinding` on `ctx`, which runs its `Loader` and returns the `Injector.Provider` that binds the loaded value to its token. The jobs run through `runAll`, and the returned providers are the data injector's bindings for that level.

`runAll` takes the jobs in declaration order. With fewer than two jobs it runs them inline. With two or more it runs them through `Concurrent.mapBounded`. A worker thread that fails before returning yields `Limits.RESOLVER_FAILED` for its job. When every job has finished, `runAll` returns all `Ok` values in order. If any job returned `Err`, it returns the first `Err` in declaration order, not the first to finish. Completion order therefore never changes the reported reason for the same inputs.

The module does not decide what a failure means for a navigation. The router maps the returned reason to `NavOutcome.ResolveFailed(path, reason)`, leaves the levels it already entered, and keeps the active route.

## Negative Logic (Prohibited Paths)

- Never return a later declared failure when an earlier declared one failed; the first `Err` in declaration order is the only one reported.
- Never report completion order as the failure reason; a job that finishes first does not decide the result.
- Never run a job that a route did not declare; the jobs come only from `resolvers` and `provides`.
- Never hold state between calls; both entry points are functions of the route and the context.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why do resolvers and typed loaders live in their own module?
  **A:** Running loaders is one concern with one rule, first failure in declaration order, shared by text and typed data; the router only decides what a failure means for the navigation. It also keeps the router well under the file limit. _Rejected:_ a second copy of the concurrency code for typed loaders.
- **Q:** Why run jobs inline when there is only one?
  **A:** A single job gains nothing from a thread, and a thread adds a failure mode of its own. The same rule applies as for the router's resolvers, so a route with one loader behaves as if the concurrency did not exist.
- **Q:** Why is the reported failure the first in declaration order?
  **A:** Completion order changes between runs. Declaration order makes the reason stable for the same inputs, so a test or a log line names the same loader every time.

## Related

- [[src/PuduLangSmf/Web/Route]] — supplies the `Route`, `RouteContext`, `Params`, `Loader`, and `DataBinding` types run here.
- [[src/PuduLangSmf/Web/Router]] — calls `resolveAll` and `provideAll` when a level is entered and maps a failure to `ResolveFailed`.
- [[src/PuduLangSmf/Constants/Limits]] — names `RESOLVER_FAILED`, the reason for a failed worker thread.
- [[src/PuduLangSmf/Di/Injector]] — supplies `Provider`, which a typed loader's binding returns.
- [[src/PuduLangSmf/Core/Callback]] — supplies `Thunk` for the jobs.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/Router]]
