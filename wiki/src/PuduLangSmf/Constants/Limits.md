---
type: module
path: "@root/src/PuduLangSmf/Constants/Limits.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Constants.Limits]
---

# PuduLangSmf.Constants.Limits

## Purpose

fixed runtime limits, cancellation reasons, hydration attributes, and inspector constants

## Interface

### Signatures

```pudu
export const DEFAULT_HISTORY_LIMIT: Int
export const MAX_ALIAS_DEPTH: Int
export const ATTR_STATE_SCRIPT: Str
export const FALLBACK_SELECTOR: Str
export const ATTR_BIND_TEXT: Str
export const ATTR_BIND_VALUE: Str
export const ATTR_BIND_ACTION: Str
export const ATTR_INSPECTOR: Str
export const INSPECTOR_TITLE: Str
export const ATTR_DEFER: Str
export const ATTR_DEFER_TRIGGER: Str
export const ATTR_DEFER_HYDRATE: Str
export const ATTR_DEFER_READY: Str
export const ATTR_DEFER_HYDRATED: Str
export const ATTR_DEFER_CONTENT: Str
export const ATTR_COMPONENT: Str
export const ATTR_OUTLET: Str
export const ATTR_KEY: Str
export const ATTR_SIGNAL_ROW: Str
export const ATTR_FILTER: Str
export const CANCEL_SUPERSEDED: Str
export const CANCEL_ABORTED: Str
export const CANCEL_DEACTIVATED: Str
export const RESOLVER_FAILED: Str
export const REJECT_ENTER: Str
export const REJECT_LEAVE: Str
export const REJECT_UNSAFE_URL: Str
export const REJECT_REDIRECT_LOOP: Str
export const REJECT_NAVIGATION_FAILED: Str
export const MAX_QUERY_PAIRS: Int
export const MAX_REDIRECTS: Int
export const REST_SEGMENT: Str
export const RANK_STATIC: Int
export const RANK_END: Int
export const RANK_REST: Int
export const MAX_ROUTE_DEPTH: Int
export const MAX_EFFECT_PASSES: Int
export const MAX_ERROR_REPORTS: Int
export const MAX_SETTLE_PASSES: Int
```

## Algorithm

Implements `PuduLangSmf.Constants.Limits` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies. The three cancel reasons are the strings a stop token carries: `CANCEL_SUPERSEDED` when a newer load or navigation replaces the work, `CANCEL_ABORTED` when an explicit abort or cancel stops it, and `CANCEL_DEACTIVATED` when a route is left or disposed. `MAX_QUERY_PAIRS` bounds query parsing in `Web.RoutePath`, and `MAX_REDIRECTS` bounds redirect chains in `Web.Router`. `RESOLVER_FAILED` (`"resolver-failed"`) is the reason `Web.Router` reports when a resolver's thread fails before it returns a `Result`.

The five `REJECT_*` names are the prefixes of the rejection reasons `Web.Router` reports, each followed by the route path or target it concerns: `REJECT_ENTER` (`"canActivate:"`) for an activation guard, `REJECT_LEAVE` (`"canDeactivate:"`) for a leave guard, `REJECT_UNSAFE_URL` (`"unsafe-url:"`) for an unsafe target, `REJECT_REDIRECT_LOOP` (`"redirect-loop:"`) for too many redirects, and `REJECT_NAVIGATION_FAILED` (`"navigation-failed"`) for a background navigation whose thread failed. `Web.NavFault` matches these prefixes to classify each reason as a numbered error.

Route pattern constants sit here so the parser, the ranking, and the validator agree. `REST_SEGMENT` (`"**"`) is both the trailing pattern segment and the parameter key that holds the remaining URL segments. The ranks order segments from most to least specific: `RANK_STATIC` (4) for static text, which sits above every typed parameter kind; `RANK_END` (-1) where a pattern has no more segments, so an exact end outranks a trailing `**`; and `RANK_REST` (-2) for the trailing `**` itself. `MAX_ROUTE_DEPTH` (16) bounds nesting: matching returns no match below it, and `Web.RouteCheck` rejects an eager tree that exceeds it.

`MAX_ERROR_REPORTS` (256) bounds the reports an `ErrorHandler` keeps; the oldest are dropped first.

`FALLBACK_SELECTOR` (`"smf-host"`, since 0.1.2) is the custom element a component host renders as when its selector is refused. `Core.Security.sanitizeSelector` returns it for an unsafe selector. The value is a valid custom element name, so it passes the selector policy itself and sanitizing an already sanitized selector changes nothing.

`MAX_ALIAS_DEPTH` is deprecated in 0.1.2: dependency resolution bounds cycles by the resolution path, so no depth limit is read.

`MAX_SETTLE_PASSES` (8) bounds how many tick-and-wait passes `View.renderToString` runs. Each pass renders the view once and waits for its pending work. A view that is still changing after the last pass is reported with that bound in its message.

`MAX_EFFECT_PASSES` (100) bounds how many passes `Core.Schedule` runs for one settle. A pass runs every watched effect; the bound stops an effect that writes a signal it reads from looping forever, and the drain resumes on the next write.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.
- Never spell a cancel reason or bound as a literal at a call site; use the named constant.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Constants.Limits` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Constants.Limits` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do attribute names live in one constants module?
  **A:** Attribute names live in one constants module so renderers and the browser bridge cannot drift. Adds `ATTR_COMPONENT`, `ATTR_OUTLET`, `ATTR_KEY`, `ATTR_SIGNAL_ROW`, and `ATTR_FILTER`.
- **Q:** Why are cancel reasons named constants rather than free strings?
  **A:** A reason is read by whoever observes the token, so the three causes must match exactly everywhere they are fired. One named value per cause prevents a typo from producing an unmatched reason.
- **Q:** Why 64 query pairs and 10 redirects?
  **A:** Both bound work per navigation for URLs that come from outside the application.
- **Q:** Why is the fallback selector `smf-host` rather than `div`?
  **A:** A refused selector must still produce a host, and the fallback has to survive the same policy it stands in for. `div` is a built-in element that carries no component identity, while `smf-host` is a hyphenated custom name, so it is accepted by `SelectorContext` and `sanitizeSelector` returns the same value when applied twice. _Rejected:_ `div`, which is not a custom element name and so would fail the policy it is the fallback for. Legitimate routes use a handful of query keys and a redirect chain of one or two hops, so the limits do not constrain real use.
- **Q:** Why is the rank of a trailing `**` below the end of a pattern?
  **A:** A pattern that ends exactly at a URL is more specific than one that swallows the rest of it. Ranking the trailing `**` at -2 and the exact end at -1 makes an exact route win over a catch-all at the same position, whatever the declaration order. _Rejected:_ giving the catch-all no rank, which would make ties depend on declaration order.
- **Q:** Why is the effect pass bound 100?
  **A:** An effect that writes a signal it also reads re-dirties the schedule on every pass. A hundred passes is far beyond any chain of effects that settle in a few steps, and the bound keeps such a loop from stalling the write that triggered it. _Rejected:_ no bound, which makes a self-writing effect hang the caller.
- **Q:** Why is the settle pass bound 8?
  **A:** A page settles in a few passes: one renders the first page, one renders what the loads changed, and one confirms that nothing changed. Eight allows a page with several dependent loads and stops a view that never settles. _Rejected:_ no bound, which lets a view that keeps changing hang its caller.
- **Q:** Why is the route depth bound 16?
  **A:** Route trees come from application code, but the matcher walks them once per navigation. Sixteen levels is far beyond a real layout and keeps a mistaken recursive table from stalling a navigation. Validation reports a deeper eager tree before it mounts.

## Related

- [[src/PuduLangSmf/Web/Router]] — uses the cancel reasons and `MAX_REDIRECTS`.
- [[src/PuduLangSmf/Web/RoutePath]] — uses `MAX_QUERY_PAIRS`, `REST_SEGMENT`, the rank constants, and `MAX_ROUTE_DEPTH`.
- [[src/PuduLangSmf/Web/RouteCheck]] — uses `REST_SEGMENT` and `MAX_ROUTE_DEPTH` to validate a route tree.
- [[src/PuduLangSmf/Resource/Resource]] — uses the cancel reasons for superseded and aborted loads.
- [[src/PuduLangSmf/Di/Injector]] — uses `MAX_ALIAS_DEPTH`.
- [[src/PuduLangSmf/Core/Schedule]] — uses `MAX_EFFECT_PASSES`.
- [[src/PuduLangSmf/Web/Flow]] — uses `ATTR_KEY` to tag each repeat item.
- [[src/PuduLangSmf/App/ErrorHandler]] — bounds the retained reports with `MAX_ERROR_REPORTS`.
- [[src/PuduLangSmf/Web/NavFault]] — matches the `REJECT_*` prefixes to their numbered errors.
- [[src/PuduLangSmf/Web/View]] — bounds its settle passes with `MAX_SETTLE_PASSES`.
- [[src/PuduLangSmf/Core/Security]] — `sanitizeSelector` returns `FALLBACK_SELECTOR`.

## Referenced by

[[src/PuduLangSmf/Constants/_MOC]]
[[src/PuduLangSmf/Core/Schedule]]
[[src/PuduLangSmf/Core/Security]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Web/Flow]]
[[src/PuduLangSmf/Resource/Resource]]
[[src/PuduLangSmf/Web/RoutePath]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf/Web/RouteCheck]]
[[src/PuduLangSmf/Web/RouteData]]
[[src/PuduLangSmf/App/ErrorHandler]]
[[src/PuduLangSmf/Web/View]]
[[src/PuduLangSmf/Web/NavFault]]
