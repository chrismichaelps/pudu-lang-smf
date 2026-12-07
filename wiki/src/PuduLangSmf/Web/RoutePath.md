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

pure URL splitting, route pattern segments, specificity ranking, and route tree matching, with no router state

## Interface

### Signatures

```pudu
export fn splitQuery(raw: Str) -> (Str, Route.Params)
export type Segment
export type Hit
export fn segmentsOf(path: Str) -> Array[Str]
export fn parseSegment(raw: Str) -> Segment
export fn ordered(routes: &Array[Route.Route]) -> Array[Route.Route]
export fn matchTree(routes: &Array[Route.Route], cleanPath: Str) -> Option[Array[Hit]]
```

## Algorithm

`splitQuery` cuts the URL at the first `?`. The path before it is the clean path. The query part is split on `&`; a pair counts only when it splits into exactly two parts on `=` and its key is non-empty. Reading stops after `Limits.MAX_QUERY_PAIRS` (64) well-formed pairs, so a hostile URL cannot grow the map without bound. Later pairs are ignored.

`segmentsOf` splits a path or pattern on `/` and drops empty segments. `parseSegment` turns one pattern segment into a `Segment`:

- `**` is `Rest`.
- A segment without a leading `:` is `Fixed` text.
- `:name` is a `Param` of kind `TextParam`.
- `:name<kind>` is a `Param` whose kind comes from `Kind.PARAM_KINDS`. An unknown kind, an empty name, or a second `<` or `>` is `Malformed`.
- A lone `:` is `Malformed`.

Every segment has a specificity rank. `Fixed` uses `RANK_STATIC`, a typed or text `Param` uses its kind's rank from `Kind.paramSpec`, and `Rest` uses `RANK_REST`. A missing segment, meaning the pattern has ended, ranks `RANK_END`.

| Segment | Rank |
| --- | --- |
| static text | 4 (`RANK_STATIC`) |
| `:name<int>` | 3 |
| `:name<slug>` | 2 |
| `:name` or `:name<text>` | 1 |
| end of pattern | -1 (`RANK_END`) |
| trailing `**` | -2 (`RANK_REST`) |

`ordered` sorts sibling routes by comparing their rank lists segment by segment. The first differing position decides, so a static segment wins over a typed one at the same position regardless of declaration order. Routes that tie on every position keep their declaration order.

`matchTree` tries the siblings of each level in that order. A route binds its own segments in turn: `Fixed` must equal the URL segment, a `Param` must be present and pass its kind's `accepts`, and `Rest` binds the remaining URL segments joined with `/` under the key `**`. `Malformed` never matches. A leaf route matches only when every URL segment is consumed. A parent route matches only through a child: it is kept when one of its children matches the remaining segments, and it is dropped otherwise. Parameters accumulate down the branch, so each `Hit` carries its own parameters and those of every level above it. Matching stops at `Limits.MAX_ROUTE_DEPTH` and returns no match beyond it.

## Negative Logic (Prohibited Paths)

- Never read router signals or hold state; every function is a pure transform of its arguments.
- Never capture a parameter from an empty segment; a `Param` needs a segment that passes its kind's `accepts`.
- Never match a parent route without a matching child.
- Never let declaration order override a more specific segment; declaration order only breaks ties.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why cap query pairs at 64?
  **A:** Every navigation parses its query, and the URL comes from outside the application. An unbounded parse lets one long URL dominate a navigation. `Limits.MAX_QUERY_PAIRS` names the bound, and pairs past it are dropped rather than rejected, so a well-formed prefix still works. _Rejected:_ failing the whole navigation on an oversized query.
- **Q:** Why rank segments instead of using declaration order?
  **A:** With first-match by declaration order, a pattern like `/users/:id` declared before `/users/new` made the static route unreachable, and the author had to remember the order. Ranking lets a static segment win at the first position where two patterns differ. Ties still keep declaration order, so an author who writes two identical shapes still gets a predictable rule.
- **Q:** Why does a parent match only through a child?
  **A:** A parent's renderer wraps its `outlet`. A navigation that stops at the parent would render an empty outlet inside a layout that expects content. _Rejected:_ letting a parent match alone, which would hide a missing child behind a half-rendered page.
- **Q:** Why does `**` bind the rest of the path under its own key?
  **A:** A catch-all route often needs the unmatched tail, such as a file path. Joining the remaining segments with `/` gives the tail as the URL wrote it, and the key `**` matches `Limits.REST_SEGMENT`, so renderers and resolvers read it by the same constant.
- **Q:** Why is matching separate from `Web.Router`?
  **A:** Matching is pure, and `activeTitle`, the router, `Web.RouteCheck`, and tests all need it. A separate module lets each of them call it without an injector or signal runtime.
- **Q:** Why are malformed query pairs dropped rather than reported?
  **A:** A navigation resolves the path, not the query grammar. Dropping a pair that is not `key=value` keeps the path and the well-formed pairs usable. _Rejected:_ returning a parse error from `splitQuery`, which would make every caller handle a failure the router cannot act on.

## Related

- [[src/PuduLangSmf/Web/Route]] — supplies the `Route` and `Params` types matched here.
- [[src/PuduLangSmf/Web/Router]] — calls `splitQuery` and `matchTree` on every navigation.
- [[src/PuduLangSmf/Web/RouteCheck]] — parses the patterns of a tree to validate them.
- [[src/PuduLangSmf/Core/Kind]] — supplies `ParamKind`, `PARAM_KINDS`, and `paramSpec` for typed segments.
- [[src/PuduLangSmf/Constants/Limits]] — names `MAX_QUERY_PAIRS`, `REST_SEGMENT`, the rank constants, and `MAX_ROUTE_DEPTH`.

## Referenced by

[[src/PuduLangSmf/Constants/Limits]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf/Web/RouteCheck]]
[[src/PuduLangSmf/Web/_MOC]]
