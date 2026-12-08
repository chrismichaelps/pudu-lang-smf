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

`splitQuery` drops the `#fragment` first, then cuts the URL at the first `?`. The path before that `?` is the clean path, and the query is everything after it, so a `?` inside a value is kept. The query is read through `Std.Url.parseQuery`. Each pair splits at its first `=`, so a value such as base64 `abc==` survives intact. A key with no `=` holds empty text. Keys and values are percent-decoded, with `+` read as a space. An empty key is skipped. When a key repeats, the first value wins. At most `Limits.MAX_QUERY_PAIRS` (64) pairs are read, and repeats and empty keys count toward that cap, so a hostile URL cannot grow the map without bound.

`segmentsOf` splits a path or pattern on `/` and drops empty segments, so trailing slashes and doubled slashes are ignored. A fragment never reaches matching. `parseSegment` turns one pattern segment into a `Segment`:

- `**` is `Rest`.
- A segment without a leading `:` is `Fixed` text.
- `:name` is a `Param` of kind `TextParam`.
- `:name<kind>` is a `Param` whose kind comes from `Kind.PARAM_KINDS`.
- A parameter name must be an identifier: a letter or `_`, then letters, digits, or `_`. `:**`, `::id`, `:2id`, and `:a-b` are `Malformed`.
- A typed segment must be exactly `:name<kind>`. `:id<int>>`, `:id<int>x`, `:id<<int>>`, `:id<>`, `:<int>`, an unknown kind, and an upper-case kind are `Malformed`.
- A lone `:` is `Malformed`.

Static and parameter segments compare their percent-decoded text, using `Std.Url.decodeSegment`, which keeps `+` as a literal character. `/users/%37` therefore binds `7`, and parameter values in `Params` hold the decoded text. An encoded `%2F` decodes inside one segment and never splits it. A trailing `**` is the exception. It binds the remaining segments as written, still encoded and joined with `/`, so a decoded `/` in the tail never reads as a separator.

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
- Never compare an undecoded static or parameter segment with its pattern text.
- Never decode a trailing `**` rest; a decoded `/` in the tail would read as a separator.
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
- **Q:** Why are query pairs with an empty key skipped rather than reported?
  **A:** A navigation resolves the path, not the query grammar. Skipping a pair no reader can name keeps the path and the usable pairs. _Rejected:_ returning a parse error from `splitQuery`, which would make every caller handle a failure the router cannot act on.
- **Q:** Why does the first value win when a query key repeats?
  **A:** It matches `Std.Url.queryValue`, so a page that reads a key through the URL helpers and a route that reads it through `queryInt` see the same value. It also resists parameter pollution. If a later duplicate overrode the first, a visitor who appended `?id=` after a value a check had already approved could change the value the page uses after the check ran. _Rejected:_ last value wins, which lets a later duplicate replace a value that was already checked.
- **Q:** Why does a trailing `**` stay encoded instead of decoding like other segments?
  **A:** The tail can be a file path. Decoding it first would turn `a%2F..%2Fb` into `a/../b`, and any reader that splits the tail again would see extra segments the URL never drew. Leaving the tail as written keeps the segment boundaries the URL set. A reader that needs the decoded text calls `Std.Url.decodeSegment` on the part it needs.

## Related

- Std.Url — supplies `parseQuery` for the query pairs and `decodeSegment` for segment text.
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
