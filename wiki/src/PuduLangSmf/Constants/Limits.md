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
export const MAX_QUERY_PAIRS: Int
export const MAX_REDIRECTS: Int
```

## Algorithm

Implements `PuduLangSmf.Constants.Limits` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies. The three cancel reasons are the strings a stop token carries: `CANCEL_SUPERSEDED` when a newer load or navigation replaces the work, `CANCEL_ABORTED` when an explicit abort or cancel stops it, and `CANCEL_DEACTIVATED` when a route is left or disposed. `MAX_QUERY_PAIRS` bounds query parsing in `Web.RoutePath`, and `MAX_REDIRECTS` bounds redirect chains in `Web.Router`.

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
  **A:** Both bound work per navigation for URLs that come from outside the application. Legitimate routes use a handful of query keys and a redirect chain of one or two hops, so the limits do not constrain real use.

## Related

- [[src/PuduLangSmf/Web/Router]] — uses the cancel reasons and `MAX_REDIRECTS`.
- [[src/PuduLangSmf/Web/RoutePath]] — uses `MAX_QUERY_PAIRS`.
- [[src/PuduLangSmf/Resource/Resource]] — uses the cancel reasons for superseded and aborted loads.
- [[src/PuduLangSmf/Di/Injector]] — uses `MAX_ALIAS_DEPTH`.

## Referenced by

[[src/PuduLangSmf/Constants/_MOC]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Resource/Resource]]
[[src/PuduLangSmf/Web/RoutePath]]
[[src/PuduLangSmf/Web/Router]]
