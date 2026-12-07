---
type: module
path: "@root/src/PuduLangSmf/Web/RoutePath.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.RoutePath]
---

# PuduLangSmf.Web.RoutePath

## Purpose

pure URL splitting and route pattern matching, with no router state

## Interface

### Signatures

```pudu
export fn splitQuery(raw: Str) -> (Str, Route.Params)
export fn matchPattern(pattern: Str, path: Str) -> Option[Route.Params]
export fn findRoute(routes: &Array[Route.Route], cleanPath: Str) -> Option[(Route.Route, Route.Params)]
```

## Algorithm

`splitQuery` cuts the URL at the first `?`. The path before it is the clean path. The query part is split on `&`; a pair counts only when it splits into exactly two parts on `=` and its key is non-empty. Reading stops after `Limits.MAX_QUERY_PAIRS` (64) well-formed pairs, so a hostile URL cannot grow the map without bound. Later pairs are ignored.

`matchPattern` returns every parameter it captured. The pattern `"**"` matches any path with no parameters. Otherwise both pattern and path are split on `/` with empty segments dropped; the segment counts must agree. A segment starting with `:` captures the path segment at the same index under the name after the colon. Any other segment must equal the path segment exactly.

`findRoute` walks the table in declaration order and returns the first route whose pattern matches, with its parameters. Declaration order is therefore the precedence rule, and `Route.validateRoutes` rejects duplicate patterns so no two entries compete for the same path.

## Negative Logic (Prohibited Paths)

- Never read router signals or hold state; every function is a pure transform of its arguments.
- Never capture a parameter from an empty segment.
- Never reorder the route table to change precedence.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why cap query pairs at 64?
  **A:** Every navigation parses its query, and the URL comes from outside the application. An unbounded parse lets one long URL dominate a navigation. `Limits.MAX_QUERY_PAIRS` names the bound, and pairs past it are dropped rather than rejected, so a well-formed prefix still works. _Rejected:_ failing the whole navigation on an oversized query.
- **Q:** Why is the first matching route the winner?
  **A:** Declaration order is the precedence contract a route author can read from the table. Duplicate patterns are rejected by validation, so first-match never hides a second candidate.
- **Q:** Why is matching separate from `Web.Router`?
  **A:** Matching is pure, and `activeTitle`, the router, and tests all need it. A separate module lets each of them call it without an injector or signal runtime.
- **Q:** Why are malformed query pairs dropped rather than reported?
  **A:** A navigation resolves the path, not the query grammar. Dropping a pair that is not `key=value` keeps the path and the well-formed pairs usable. _Rejected:_ returning a parse error from `splitQuery`, which would make every caller handle a failure the router cannot act on.

## Related

- [[src/PuduLangSmf/Web/Route]] — supplies the `Route` and `Params` types matched here.
- [[src/PuduLangSmf/Web/Router]] — calls `splitQuery` and `findRoute` on every navigation.
- [[src/PuduLangSmf/Constants/Limits]] — names `MAX_QUERY_PAIRS`.

## Referenced by

[[src/PuduLangSmf/Constants/Limits]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf/Web/_MOC]]
