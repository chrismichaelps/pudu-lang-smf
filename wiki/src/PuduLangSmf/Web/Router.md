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

signal-driven router over a nested route tree with cancellable, supersedable navigation, concurrent resolvers, and per-level route DI

## Interface

### Signatures

```pudu
export type NavOutcome = Navigated(Str) | Redirected(Str) | GuardRejected(Str) | NotFound(Str) | Cancelled(Str) | ResolveFailed(Str, Str)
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

Route definitions (`route`, `redirect`, `lazy`, `RouteContext`, `Route`, `Params`, `Resolver`, `Renderer`) live in [[src/PuduLangSmf/Web/Route]]. URL splitting, pattern parsing, ranking, and tree matching live in [[src/PuduLangSmf/Web/RoutePath]]. Tree validation lives in [[src/PuduLangSmf/Web/RouteCheck]].

## Algorithm

The active branch is an array of levels, one per matched route from the top-level route down to the leaf. A `Level` holds the route, its route-scoped injector, its stop token, and the `RouteContext` it was entered with, which carries the level's accumulated resolver data.

Every navigation takes a ticket from an atomic counter and installs itself as `inflight` under the `commit` lock. Installing a ticket fires the previous inflight token with `Limits.CANCEL_SUPERSEDED`, so a newer navigation always cancels the older one. `release` clears `inflight` only while it still holds the caller's ticket.

`navigateInternal` runs the steps in order. It rejects unsafe URLs with the `Limits.REJECT_UNSAFE_URL` reason, stops with the `Limits.REJECT_REDIRECT_LOOP` reason when the redirect depth passes `Limits.MAX_REDIRECTS`, and returns `Cancelled` when the token has fired. The reasons keep their text from before the constants were named. It then splits the query and matches the path with `RoutePath.matchTree`. No match yields `NotFound`.

`follow` handles a matched branch. When the leaf is a redirect, it recurses with depth plus one and maps a final `Navigated` to `Redirected`. Otherwise it computes the shared depth: the number of leading active levels whose route pattern and parameters equal the new branch's. Only the levels being left are checked. Unless this is the initial entry, their `canDeactivate` guards run from the deepest level up. `leaveBlocked(current, keep, targetUrl)` gives each guard a copy of its level's context with `destination` set to the full target URL, query included, so a guard can see where the navigation is going. Each guard returns a `Route.Verdict`, and the first non-`Allow` verdict decides. `Deny` yields `GuardRejected("canDeactivate:<path>")`. `RedirectTo(target)` is handled by `leaveBlocked`, which returns `Option[NavOutcome]`: `None` lets the navigation proceed, and a value ends it. A redirect from a leave guard runs `divert` to `target` through the same safe-path check and redirect bound. Shared levels are not checked and keep their injectors and stop tokens.

`enterLevels` creates each new level's child injector under the level above it, or under the router's environment for the top level. The context each level's enter guards, resolvers, and typed loaders receive carries `destination` set to the target URL. The context stored on the level after it is entered carries `destination: ""`, because the level is active and no longer heading anywhere. Each level then runs `canActivate` guards in order, checking the token between guards, and reads each verdict the same way. `Deny` yields `GuardRejected("canActivate:<path>")`. `RedirectTo(target)` stops the entry, destroys the levels already entered, and diverts to `target` through `divert`, so the target counts against `Limits.MAX_REDIRECTS` and passes the safe-path check. Its resolvers and typed loaders run next through `RouteData.resolveAll` and `RouteData.provideAll`, inline for one job and through `Concurrent.mapBounded` for two or more. `RouteData` keeps every `Ok` value, and returns the first `Err` in declaration order; `admit` maps that reason to `ResolveFailed(path, reason)`. A resolver thread that fails before returning reports `ResolveFailed(path, Limits.RESOLVER_FAILED)`. Each level's resolved values merge into the data it passes to the level below, so a child reads the data its parents resolved. A failure at any level destroys the levels already entered, and the active route stays as it was.

When a level binds typed data, `enterLevels` creates a data injector named `route-data:<path>` as a child of that level's route injector and fills it with the providers from `provideAll`. The level's `context.injector` is the data injector, and the next level is created under it, so a child route reads its parents' typed data. The level's own `injector` field stays the route injector. Leaving the level destroys the route injector, and the cascade releases the data injector with it. A level with no typed data uses the route injector directly.

`divert` is the one redirect step. It is shared by route-level `redirectTo` and guard `RedirectTo` verdicts. The target is checked, the depth is counted, and a navigation that lands reports `Redirected(finalUrl)`. The original navigation's cancellation token and redirect count carry over, so a superseded navigation stops the diverted one too. Levels entered before a redirecting guard are left, and their injectors destroyed, before the divert runs. A leave guard that redirects runs again on the diverted navigation. A leave guard that always redirects therefore ends in `GuardRejected("redirect-loop:...")`. A leave guard should redirect only to a route that does not leave it, or use `Deny`.

`steer` turns the internal `Redirected(target)` stop signal from an enter or leave guard into the diverted navigation, so callers see only the outcomes listed in `NavOutcome`.

`activate` takes the `commit` lock and rechecks the token. If the token has fired, it reports failure and the caller destroys the entered levels, returning `Cancelled`. Otherwise it keeps the shared prefix, appends the entered levels, leaves the old levels beyond the prefix, and writes the active parameters, active data, and `currentPath` from the leaf. Leaving fires each level's token with `Limits.CANCEL_DEACTIVATED` and destroys its injector.

`navigateAsync` runs the same steps on a thread started by `Background.run` and returns a `Navigation` handle. `cancelNavigation` fires the token with `Limits.CANCEL_ABORTED`; a navigation that has already activated is unaffected. `awaitNavigation` blocks on the outcome and maps a failed thread to `GuardRejected("navigation-failed")`.

`outlet` renders the active branch leaf first. Each level's `render` receives a `RouteContext` whose `outlet` is the content its child just produced; the leaf receives the live parameters and data, and each body sits in a `<div>` carrying `data-smf-outlet` set to its route pattern. With no active levels it renders a not-found container. `activeTitle` matches the current URL and returns the deepest non-empty title of the branch, or an empty string when nothing matches. `dispose` swaps the active levels out and leaves them all, deepest first.

## Negative Logic (Prohibited Paths)

- Never activate a navigation whose token has fired, even if its guards have already passed.
- Never let a superseded navigation clear `inflight` for its successor.
- Never create a route injector outside a navigation; `outlet`, `activeTitle`, and `canDeactivate` read the active levels and never create one.
- Never run a `canDeactivate` guard on a level that stays active.
- Never tear down a shared parent level when a navigation changes only its child.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Router` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Router` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why store the active levels, and their injectors, on the router?
  **A:** Creating injectors in `outlet` and `canDeactivate` instantiated route-scoped providers several times per activation, gave guards a different service instance than the rendered view, and never released them. One injector per active level fixes all three. _Rejected:_ caching by route path, which would keep state alive across separate activations.
- **Q:** Why does a navigation keep the shared parent levels instead of rebuilding the branch?
  **A:** A parent such as an application shell keeps its state, its injector, and its resolved data while only its child changes. Rebuilding it on every navigation would reset that state and re-run its resolvers. A level is shared only when its pattern and parameters both match, so a different user or record still gets a fresh level. _Rejected:_ tearing down the whole branch on every navigation.
- **Q:** Why are leave guards and leave tokens applied only to the levels being left, deepest first?
  **A:** A guard on a level that stays active would block a navigation the user is not leaving that level for. Deepest first lets a child's work stop before its parent's resources are released.
- **Q:** Why does a leave guard receive the destination URL?
  **A:** Whether a level may be left often depends on where the visitor is going. A page with unsaved edits can allow a move to one of its own sub-pages and refuse a move elsewhere. A leave guard that cannot see the target has to guess. `leaveBlocked` sets `destination` on a copy of each level's context to the full target, query included. Entered levels store `destination: ""`, so an active route never reports a target it has already reached. _Rejected:_ a separate parameter for leave guards, which would change the `Guard` type and every existing guard.
- **Q:** Why does the outlet render from the active levels rather than `currentPath`?
  **A:** A guard-rejected initial entry still leaves `currentPath` at the requested URL; rendering by path would show a route whose guard refused it. _Rejected:_ resetting `currentPath`, which would lose the requested URL.
- **Q:** Why does the outlet render the leaf first?
  **A:** Each parent body needs its child's rendered content as `RouteContext.outlet`, so the leaf must exist before the parent is drawn around it.
- **Q:** Why is the title the deepest non-empty one?
  **A:** A child page's title should replace its shell's title, but a child that declares no title should not blank the title its parent set.
- **Q:** Why does a newer navigation cancel the older one instead of queuing behind it?
  **A:** Only the latest navigation reflects what the user wants. A queued stale navigation would activate a route the user already left. Superseded navigations fire `CANCEL_SUPERSEDED`, so their guards and resolvers can stop early. _Rejected:_ a FIFO queue of navigations.
- **Q:** Why does activation check the token inside the commit lock?
  **A:** A token can fire between a check outside the lock and the swap. Checking inside the lock makes the check and the swap one step, so a stale navigation cannot replace a newer active route. The swap also writes three signals, which a single compare-and-swap cannot cover. _Rejected:_ lock-free compare-and-swap of the active cell.
- **Q:** Why run resolvers concurrently only when there are two or more?
  **A:** Independent loaders otherwise add their latencies together. A single resolver gains nothing from a thread, so it runs inline. _Rejected:_ always spawning a thread per resolver.
- **Q:** Why does a level with typed data get a separate data injector?
  **A:** A level's injector exists before its guards run, and an injector's bindings are fixed when it is built. Loaded values arrive after the guards, so they go into a child injector built from them; leaving the level destroys the route injector and the cascade releases the data. _Rejected:_ mutable bindings on a live injector.
- **Q:** Why does a redirecting guard continue the same navigation rather than return `GuardRejected`?
  **A:** The caller asked to reach a page; landing on the sign-in page is the outcome, so it reports `Redirected` and shares the redirect limit, the safe-path check, and the cancellation token of the original navigation. _Rejected:_ returning the target for the caller to navigate to, which leaves a gap where a newer navigation can interleave.
- **Q:** Why does a cancelled navigation return `Cancelled` rather than `GuardRejected`?
  **A:** No guard refused a superseded or aborted navigation. Callers need to tell caller-initiated cancellation apart from policy rejection.
- **Q:** Why does leaving a route fire its stop token?
  **A:** Work tied to a route's `RouteContext.stop` should end once that route is no longer shown. `CANCEL_DEACTIVATED` records that cause.
- **Q:** Why is a resolver failure its own outcome instead of a guard rejection?
  **A:** A guard refusal is policy; a resolver failure is a broken dependency the caller may retry or report. Folding both into `GuardRejected` hid the reason and made the two impossible to tell apart. _Rejected:_ encoding the reason inside the `GuardRejected` text.
- **Q:** Why does the first failure in declaration order win when resolvers run concurrently?
  **A:** Completion order changes between runs; declaration order makes the reported reason stable for the same inputs. _Rejected:_ the first failure to finish.

## Related

- [[src/PuduLangSmf/Web/Route]] — route definitions, `RouteContext`, and lazy children.
- [[src/PuduLangSmf/Web/RoutePath]] — URL splitting, pattern ranking, and tree matching.
- [[src/PuduLangSmf/Web/RouteCheck]] — validates the route tree before the router mounts it.
- [[src/PuduLangSmf/Web/RouteData]] — runs the resolvers and typed loaders of each entered level.
- [[src/PuduLangSmf/Core/Background]] — starts `navigateAsync` work on its own thread.
- [[src/PuduLangSmf/Constants/Limits]] — cancel reasons, rejection prefixes, redirect bound, and the depth bound.
- [[src/PuduLangSmf/Web/NavFault]] — classifies each outcome, including the rejection reasons, as a numbered error.
- [[src/PuduLangSmf/Di/Injector]] — creates and destroys route-scoped injectors.
- [[src/PuduLangSmf/Core/Security]] — rejects unsafe navigation URLs.
- [[src/PuduLangSmf]] — the facade exposes `createRouter`.

## Referenced by

[[src/PuduLangSmf/Constants/Limits]]
[[src/PuduLangSmf/Core/Background]]
[[src/PuduLangSmf/Core/Security]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/RouteData]]
[[src/PuduLangSmf/Web/RoutePath]]
[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf]]
[[src/PuduLangSmf/Web/NavFault]]
