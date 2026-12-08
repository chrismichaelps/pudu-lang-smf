---
type: module
path: "@root/src/PuduLangSmf/Web/Route.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.Route]
---

# PuduLangSmf.Web.Route

## Purpose

declarative route definitions, nested and lazily built children, and the navigation context each route level receives, kept free of router state and validation

## Interface

### Signatures

```pudu
export type Params = Map[Str, Str]
export type RouteContext
export type Loader[T] = fn(&RouteContext) -> Result[T, Str]
export type Resolver = Loader[Str]
export type DataBinding = fn(&RouteContext) -> Result[Injector.Provider, Str]
export type Renderer = fn(&RouteContext) -> H.Node
export type Verdict = Allow | Deny | RedirectTo(Str)
export type Guard = fn(&RouteContext) -> Verdict
export type LazyChildren
export type Route
export fn route(path: Str, title: Str, render: Renderer) -> Route
export fn redirect(path: Str, target: Str) -> Route
export fn lazy(path: Str, title: Str, render: Renderer, load: Thunk[Array[Route]]) -> Route
export fn childrenOf(parent: &Route) -> Array[Route]
export fn isParent(r: &Route) -> Bool
export fn intParam(ctx: &RouteContext, name: Str) -> Option[Int]
export fn queryInt(ctx: &RouteContext, name: Str) -> Option[Int]
export fn allowIf(check: Predicate[RouteContext]) -> Guard
export fn redirectUnless(check: Predicate[RouteContext], target: Str) -> Guard
export fn resolveTo[T](tok: &Token.InjectionToken[T], load: Loader[T]) -> DataBinding
```

`Route.canActivate` and `Route.canDeactivate` are `Array[Guard]`. `Route.provides` is `Array[DataBinding]`, and `route` sets it to `[]`.

## Algorithm

`route` builds a `Route` record with no redirect, providers, guards, resolvers, or children; callers override those fields with record spread. `redirect` spreads `route(path, "", blank)` and sets `redirectTo`. The private `blank` renderer returns an empty node, so every `Route` has a total `render` even though redirect routes never activate.

A route pattern is a path of segments. A segment is static text, `:name` (text parameter), `:name<int>`, `:name<slug>`, or `:name<text>` (typed parameter), or a trailing `**` that binds the remaining URL segments. `Web.RoutePath` parses and ranks these segments.

`children` holds nested routes that are matched against the URL segments after this route's own. `loadChildren` holds the same kind of table built on first use. `lazy` creates a route whose `loadChildren` is a `LazyChildren` record: the `load` thunk, a cache cell that starts empty, and a mutex. `childrenOf` returns the eager `children` when there is no lazy table. Otherwise it takes the mutex, returns the cached table when one exists, and otherwise runs `load` once, stores the result, and returns it. Later calls, including calls from other navigations, reuse the cache. A failed lock returns no children.

`isParent` is true when a route has eager children or a lazy table. `intParam` reads a bound parameter as an integer through `Kind.canonicalInt`, so only the canonical decimal form parses. It returns `None` when the parameter is absent or is not canonical, such as `+7`, `007`, or `-0`, or when the value is outside the 64-bit range. `queryInt` reads a query value under the same rule and returns `None` when the key is absent.

A guard answers with a `Verdict`. `Allow` lets the navigation through, `Deny` refuses it, and `RedirectTo(target)` sends it to another URL. The router reads the verdicts in order and the first non-`Allow` verdict decides. Two adapters cover the common shapes. `allowIf(check)` returns `Allow` when the predicate holds and `Deny` otherwise. `redirectUnless(check, target)` returns `Allow` when the predicate holds and `RedirectTo(target)` otherwise. Both return a plain `fn` value, so they are stored in `canActivate` or `canDeactivate` like any other guard. The router, not this module, applies the verdict.

A `Loader[T]` answers with a `Result[T, Str]`. A resolver is a `Loader[Str]`. `Ok(value)` stores the value in `RouteContext.data` under the resolver's name, where the route's renderer, its child routes, and later resolvers can read it. `Err(reason)` stops the navigation; the router reports the reason with the route's path. The router, not this module, runs resolvers and decides what a failure means.

Typed route data is bound through the injector. A `DataBinding` runs one `Loader[T]` and returns the `Injector.Provider` that binds its value to a token. `resolveTo(tok, load)` builds that binding with `Injector.useValue`, so the loaded value is stored under `tok`. A route's `provides` list holds these bindings. The router runs them after the route's guards and collects the providers into a data injector under the level's injector, so the page, its leave guards, and child routes read the value with `Injector.inject`. `Web.RouteData` runs the bindings and reports the first failure in declaration order.

`RouteContext` carries the matched path, parameters, query, resolved data, the route-scoped injector, `stop`, and `outlet`. `params` holds the percent-decoded value of each bound parameter, and `**` holds the rest of the path still encoded. `query` holds the percent-decoded value of each key, and a repeated key keeps its first value. `stop` is a `Cancel.Token` that fires when the navigation is superseded or cancelled, or when the route is left. `outlet` is the rendered content of the active child route; it is empty for leaf routes, guards, and resolvers.

Route table validation is not part of this module. It lives in [[src/PuduLangSmf/Web/RouteCheck]].

## Negative Logic (Prohibited Paths)

- Never read or write router signals from this module; route definitions are data plus pure functions.
- Never import `PuduLangSmf.Web.Router`; the dependency runs one way, from the router to the route definitions.
- Never build a lazy child table outside `childrenOf`; the cache and lock exist so the loader runs once.
- Never spell a route renderer or resolver as an inline `fn(...) -> R` type; use `Renderer` and `Resolver`.
- Never redirect from a guard by starting a second navigation; return `RedirectTo` so the redirect stays inside the bound and the safe-path check.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why split route definitions out of `Web.Router`?
  **A:** Route tables are needed by the facade and by callers that validate or build them before any router exists. Keeping them in the router module forced those callers to depend on router state. The split makes the dependency one way. _Rejected:_ keeping one module that holds both the definitions and the navigation state.
- **Q:** Why is a guard's answer a three-way verdict instead of a Bool?
  **A:** The most common guard sends a signed-out visitor to sign in. With a Bool the caller had to catch the rejection and start a second navigation, outside the redirect bound and after the refused state was visible. A verdict keeps the redirect inside the navigation that asked. _Rejected:_ a separate redirect callback list, which splits one decision across two fields.
- **Q:** Why keep `allowIf` instead of accepting predicates directly?
  **A:** One field type keeps guards uniform for the router and for readers; `allowIf` wraps an existing check in one call. _Rejected:_ two guard lists per direction.
- **Q:** Why does `RouteContext` carry `stop`?
  **A:** Work started for a route, such as a long fetch in a renderer, should end when that navigation is replaced or the route is left. Passing the token through the context lets route code observe the cancel without a separate registry. The token fires with `Limits.CANCEL_SUPERSEDED`, `CANCEL_ABORTED`, or `CANCEL_DEACTIVATED` depending on the cause.
- **Q:** Why is typed route data bound through the injector instead of a typed map?
  **A:** Injection tokens already carry a value type end to end, inherit from parent to child, and are released with their injector. Binding loaded values there gives route data the same lookup, scoping, and teardown as services. _Rejected:_ a second typed store keyed by route, which would need its own inheritance and cleanup.
- **Q:** Why do resolvers return `Str` rather than a richer value?
  **A:** Resolved route data is stored in the same `Params` map as path and query values, so one shape serves every reader. _Rejected:_ a typed resolver result, which would need a separate map per route.
- **Q:** Why does a resolver now return `Result[Str, Str]`?
  **A:** The value stays text for the reasons above, but a loader must be able to say it failed. A placeholder string rendered as real data, and a panic surfaced as a guard refusal with no reason. `Err` carries the reason to `NavOutcome.ResolveFailed`. _Rejected:_ a separate error callback per resolver.
- **Q:** Why does `redirect` render the private `blank` renderer instead of leaving `render` unset?
  **A:** `Route.render` is a required field. A redirect never activates, so its renderer is never called; the blank renderer keeps the record total and the type honest without a sentinel.
- **Q:** Why are `Renderer` and `Resolver` named types?
  **A:** A route's renderer and resolvers are read by role. A named alias next to `Route` states that role where the record is defined, and matches the rule that function types are named, not repeated inline.
- **Q:** Why are lazy children a cache behind a lock rather than built when the route is declared?
  **A:** A large subtree should cost nothing until a navigation first reaches it. The lock keeps two concurrent first matches from running the loader twice, and the cache keeps every later navigation from rebuilding the table. _Rejected:_ building children inside `lazy`, which would run the loader for routes the user never visits, and rebuilding on every match, which repeats work.
- **Q:** Why did route validation move out of this module?
  **A:** Validation needs the validator and the pattern parser. Keeping it here made the definitions module depend on both. The validator now lives in `Web.RouteCheck`, and this module stays data plus constructors.

## Related

- [[src/PuduLangSmf/Web/Router]] — mounts the route table and consumes `RouteContext`.
- [[src/PuduLangSmf/Web/RoutePath]] — parses, ranks, and matches the patterns of this table.
- [[src/PuduLangSmf/Web/RouteCheck]] — validates the eager route tree before mounting.
- [[src/PuduLangSmf/Web/RouteData]] — runs the text resolvers and typed loaders a route declares.
- [[src/PuduLangSmf/Core/Callback]] — supplies `Predicate[RouteContext]` for guards and `Thunk` for lazy loaders.
- [[src/PuduLangSmf/Core/Kind]] — supplies `canonicalInt`, the one integer reader behind `intParam` and `queryInt`.
- [[src/PuduLangSmf/Di/Injector]] — types the route-scoped injector in `RouteContext`.
- [[src/PuduLangSmf/Testing/Fixtures]] — provides named renderers and guards for route specs.
- [[src/PuduLangSmf]] — the facade re-exports `validateRoutes` and takes `Array[Route]` in `createRouter`.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Testing/Fixtures]]
[[src/PuduLangSmf/Web/RouteCheck]]
[[src/PuduLangSmf/Web/RouteData]]
[[src/PuduLangSmf/Web/RoutePath]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf]]
