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

declarative route definitions, the navigation context handed to route code, and route table validation, kept free of router state

## Interface

### Signatures

```pudu
export type Params = Map[Str, Str]
export type RouteContext
export type Resolver = fn(&RouteContext) -> Str
export type Renderer = fn(&RouteContext) -> H.Node
export type Route
export fn route(path: Str, title: Str, render: Renderer) -> Route
export fn redirect(path: Str, target: Str) -> Route
export fn validateRoutes(routes: &Array[Route]) -> Validation.ValidationResult
```

## Algorithm

`route` builds a `Route` record with no redirect, providers, guards, or resolvers; callers override those fields with record spread. `redirect` spreads `route(path, "", blank)` and sets `redirectTo`. The private `blank` renderer returns an empty node, so every `Route` has a total `render` even though redirect routes never activate. `RouteContext` carries the matched path, parameters, query, resolved data, the route-scoped injector, and `stop`, a `Cancel.Token` that fires when the navigation is superseded or cancelled, or when the route is left. `validateRoutes` builds a `Security.schema` with three checks: every path is `"**"` or a safe route path, every redirect target is safe and does not point back at its own path, and no two routes share a pattern. Each failed check reports its own code (`SMF_ROUTE_PATH`, `SMF_ROUTE_REDIRECT`, `SMF_ROUTE_DUPLICATE`).

The module does not import `Web.Router`. Matching lives in `Web.RoutePath`, so a route table can be built and validated without creating a router.

## Negative Logic (Prohibited Paths)

- Never read or write router signals from this module; route definitions are data plus pure functions.
- Never import `PuduLangSmf.Web.Router`; the dependency runs one way, from the router to the route definitions.
- Never accept an unsafe path or a self-redirect in `validateRoutes`.
- Never spell a route renderer or resolver as an inline `fn(...) -> R` type; use `Renderer` and `Resolver`.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why split route definitions out of `Web.Router`?
  **A:** Route tables are needed by the facade and by callers that validate or build them before any router exists. Keeping them in the router module forced those callers to depend on router state. The split makes the dependency one way. _Rejected:_ keeping one module that holds both the definitions and the navigation state.
- **Q:** Why does `RouteContext` carry `stop`?
  **A:** Work started for a route, such as a long fetch in a renderer, should end when that navigation is replaced or the route is left. Passing the token through the context lets route code observe the cancel without a separate registry. The token fires with `Limits.CANCEL_SUPERSEDED`, `CANCEL_ABORTED`, or `CANCEL_DEACTIVATED` depending on the cause.
- **Q:** Why do resolvers return `Str` rather than a richer value?
  **A:** Resolved route data is stored in the same `Params` map as path and query values, so one shape serves every reader. _Rejected:_ a typed resolver result, which would need a separate map per route.
- **Q:** Why does `redirect` render the private `blank` renderer instead of leaving `render` unset?
  **A:** `Route.render` is a required field. A redirect never activates, so its renderer is never called; the blank renderer keeps the record total and the type honest without a sentinel.
- **Q:** Why are `Renderer` and `Resolver` named types?
  **A:** A route's renderer and resolvers are read by role. A named alias next to `Route` states that role where the record is defined, and matches the rule that function types are named, not repeated inline.

## Related

- [[src/PuduLangSmf/Web/Router]] — mounts the route table and consumes `RouteContext`.
- [[src/PuduLangSmf/Web/RoutePath]] — matches patterns against the route table.
- [[src/PuduLangSmf/Core/Callback]] — supplies `Predicate[RouteContext]` for guards.
- [[src/PuduLangSmf/Di/Injector]] — types the route-scoped injector in `RouteContext`.
- [[src/PuduLangSmf/Core/Security]] — validates route paths and redirect targets.
- [[src/PuduLangSmf/Testing/Fixtures]] — provides named renderers and guards for route specs.
- [[src/PuduLangSmf]] — the facade re-exports `validateRoutes` and takes `Array[Route]` in `createRouter`.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Core/Security]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Testing/Fixtures]]
[[src/PuduLangSmf/Web/RoutePath]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf]]
