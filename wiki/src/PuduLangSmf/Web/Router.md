---
type: module
path: "@root/src/PuduLangSmf/Web/Router.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.Router]
---

# PuduLangSmf.Web.Router

## Purpose

signal-driven declarative router with parameterized routes, guards, resolvers, and route DI

## Interface

### Signatures

```pudu
export type Params = Map[Str, Str]
export type RouteContext
export type Resolver = fn(&RouteContext) -> Str
export type Route
export type NavOutcome = Navigated(Str) | Redirected(Str) | GuardRejected(Str) | NotFound(Str)
export type Router
export fn route(path: Str, title: Str, render: fn(&RouteContext) -> H.Node) -> Route
export fn redirect(path: Str, target: Str) -> Route
export fn create(env: &Injector.Injector, routes: Array[Route], initialPath: Str) -> Router
export fn navigate(router: &Router, targetUrl: Str) -> NavOutcome
export fn activeTitle(router: &Router) -> Computed.Computed[Str]
export fn validateRoutes(routes: &Array[Route]) -> Validation.ValidationResult
export fn outlet(router: &Router) -> H.Node
export fn dispose(router: &Router) -> ()
```

## Algorithm

The router keeps the activated route and its injector in a `Sync.Cell[Option[ActiveRoute]]`. Navigation runs `canDeactivate` guards against the live route injector, follows redirects with a bounded depth, creates one injector for the candidate route, runs `canActivate` guards and resolvers against it, and on success swaps it in and destroys the previous route injector. A rejected candidate's injector is destroyed immediately. `outlet` renders the active route with its live injector and tracks `currentPath`, `activeParams`, and `activeData`; with no active route (for example a rejected initial entry) it renders the not-found container. `dispose` releases the active route injector.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.
- Never create a route injector outside navigation; `outlet` and `canDeactivate` reuse the active one.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Router` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Router` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why store the active route injector on the router?
  **A:** Creating injectors in `outlet` and `canDeactivate` instantiated route-scoped providers several times per activation, gave guards a different service instance than the rendered view, and never released them. One injector per activation fixes all three. _Rejected:_ caching by route path, which would keep state alive across separate activations.
- **Q:** Why does the outlet render from the active route rather than `currentPath`?
  **A:** A guard-rejected initial entry still leaves `currentPath` at the requested URL; rendering by path would show a route whose guard refused it. _Rejected:_ resetting `currentPath`, which would lose the requested URL.
- **Q:** Why are route parameter maps and resolvers named types?
  **A:** `Params = Map[Str, Str]` names the shape shared by path params, query, and resolved data; `Resolver` names the loader role. Guards are `Array[Predicate[RouteContext]]` and resolvers are `Array[(Str, Resolver)]`, so each function-typed field reads by its role.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
