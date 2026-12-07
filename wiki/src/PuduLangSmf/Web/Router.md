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

signal-driven declarative router with cancellable, supersedable navigation, concurrent resolvers, and route DI

## Interface

### Signatures

```pudu
export type NavOutcome = Navigated(Str) | Redirected(Str) | GuardRejected(Str) | NotFound(Str) | Cancelled(Str)
export type Navigation = { stop: Cancel.Token, outcome: Future.Future[NavOutcome] }
export type Router
export fn create(env: &Injector.Injector, routes: Array[Route.Route], initialPath: Str) -> Router
export fn navigate(router: &Router, targetUrl: Str) -> NavOutcome
export fn navigateAsync(router: &Router, targetUrl: Str) -> Navigation
export fn awaitNavigation(nav: &Navigation) -> NavOutcome
export fn cancelNavigation(nav: &Navigation) -> ()
export fn activeTitle(router: &Router) -> Computed.Computed[Str]
export fn outlet(router: &Router) -> H.Node
export fn dispose(router: &Router) -> ()
```

Route definitions (`route`, `redirect`, `validateRoutes`, `RouteContext`, `Route`, `Params`, `Resolver`, `Renderer`) live in [[src/PuduLangSmf/Web/Route]]. URL splitting and pattern matching live in [[src/PuduLangSmf/Web/RoutePath]].

## Algorithm

Every navigation takes a ticket from an atomic counter and installs itself as `inflight` under the `commit` lock. Installing a ticket fires the previous inflight token with `Limits.CANCEL_SUPERSEDED`, so a newer navigation always cancels the older one. `release` clears `inflight` only while it still holds the caller's ticket.

`navigateInternal` runs the steps in order: reject unsafe URLs, stop when the redirect depth passes `Limits.MAX_REDIRECTS`, return `Cancelled` when the token has fired, run the active route's `canDeactivate` guards unless this is the initial entry, then match the path with `RoutePath.findRoute`. A redirect recurses with depth plus one. Any other match creates a child injector named after the route, runs `canActivate` guards in order (checking the token between guards), and resolves data. Resolvers run inline for one entry and through `Concurrent.mapBounded` for two or more; a resolver failure yields `GuardRejected("resolver:<path>")`.

`activate` takes the `commit` lock, rechecks the token, swaps the new `ActiveRoute` into `active`, fires the previous route's token with `Limits.CANCEL_DEACTIVATED`, destroys the previous injector, and then writes params, data, and `currentPath`. Only a live navigation can activate. A rejected or cancelled candidate destroys its own injector.

`navigateAsync` runs the same steps on a thread started by `Background.run` and returns a `Navigation` handle. `cancelNavigation` fires the token with `Limits.CANCEL_ABORTED`; a navigation that has already activated is unaffected. `awaitNavigation` blocks on the outcome and maps a failed thread to `GuardRejected("navigation-failed")`. `outlet` renders the active route with a live `RouteContext` and tracks signals. `dispose` fires `CANCEL_DEACTIVATED` and destroys the active injector.

## Negative Logic (Prohibited Paths)

- Never activate a navigation whose token has fired, even if its guards have already passed.
- Never let a superseded navigation clear `inflight` for its successor.
- Never create a route injector outside navigation; `outlet` and `canDeactivate` reuse the active one.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Router` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Router` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why store the active route injector on the router?
  **A:** Creating injectors in `outlet` and `canDeactivate` instantiated route-scoped providers several times per activation, gave guards a different service instance than the rendered view, and never released them. One injector per activation fixes all three. _Rejected:_ caching by route path, which would keep state alive across separate activations.
- **Q:** Why does the outlet render from the active route rather than `currentPath`?
  **A:** A guard-rejected initial entry still leaves `currentPath` at the requested URL; rendering by path would show a route whose guard refused it. _Rejected:_ resetting `currentPath`, which would lose the requested URL.
- **Q:** Why does a newer navigation cancel the older one instead of queuing behind it?
  **A:** Only the latest navigation reflects what the user wants. A queued stale navigation would activate a route the user already left. Superseded navigations fire `CANCEL_SUPERSEDED`, so their guards and resolvers can stop early. _Rejected:_ a FIFO queue of navigations.
- **Q:** Why does activation check the token inside the commit lock?
  **A:** A token can fire between a check outside the lock and the swap. Checking inside the lock makes the check and the swap one step, so a stale navigation cannot replace a newer active route. The swap also writes three signals, which a single compare-and-swap cannot cover. _Rejected:_ lock-free compare-and-swap of the active cell.
- **Q:** Why run resolvers concurrently only when there are two or more?
  **A:** Independent loaders otherwise add their latencies together. A single resolver gains nothing from a thread, so it runs inline. _Rejected:_ always spawning a thread per resolver.
- **Q:** Why does a cancelled navigation return `Cancelled` rather than `GuardRejected`?
  **A:** No guard refused a superseded or aborted navigation. Callers need to tell caller-initiated cancellation apart from policy rejection.
- **Q:** Why does leaving a route fire its stop token?
  **A:** Work tied to a route's `RouteContext.stop` should end once that route is no longer shown. `CANCEL_DEACTIVATED` records that cause.
- **Q:** Why are route parameter maps and resolvers named types?
  **A:** They now live in `Web.Route`, where `Params`, `Resolver`, and `Renderer` name each role next to the record that uses them.

## Related

- [[src/PuduLangSmf/Web/Route]] — route definitions, `RouteContext`, and route validation.
- [[src/PuduLangSmf/Web/RoutePath]] — URL splitting and pattern matching.
- [[src/PuduLangSmf/Core/Background]] — starts `navigateAsync` work on its own thread.
- [[src/PuduLangSmf/Constants/Limits]] — cancel reasons and redirect bound.
- [[src/PuduLangSmf/Di/Injector]] — creates and destroys route-scoped injectors.
- [[src/PuduLangSmf/Core/Security]] — rejects unsafe navigation URLs.
- [[src/PuduLangSmf]] — the facade exposes `createRouter`.

## Referenced by

[[src/PuduLangSmf/Constants/Limits]]
[[src/PuduLangSmf/Core/Background]]
[[src/PuduLangSmf/Core/Security]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Web/RoutePath]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf]]
