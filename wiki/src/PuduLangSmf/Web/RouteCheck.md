---
type: module
path: "@root/src/PuduLangSmf/Web/RouteCheck.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.RouteCheck]
---

# PuduLangSmf.Web.RouteCheck

## Purpose

declarative validation of a route tree before a router mounts it: safe paths, well-formed patterns, safe redirects, unique sibling patterns, and a bounded depth

## Interface

### Signatures

```pudu
export fn validateRoutes(routes: &Array[Route.Route]) -> Validation.ValidationResult
```

## Algorithm

`validateRoutes` flattens the eager route tree into a facts record. The record holds every eagerly declared route at any depth, each group of sibling routes (the top level included as one group), and the deepest eager nesting, where the top level counts as 1. Lazy children are skipped during the walk, so validating a table never runs a `loadChildren` loader.

The facts feed a `Security.schema` of five `Security.check` rules, evaluated in this order:

| Rule | Code | Passes when |
| --- | --- | --- |
| `paths` | `SMF_ROUTE_PATH` | every path is `"**"` or passes `Security.isSafeRoutePath` |
| `patterns` | `SMF_ROUTE_PARAM` | every pattern parses with known parameter kinds, and `**` appears only as the last segment |
| `redirects` | `SMF_ROUTE_REDIRECT` | every redirect target is a safe route path and differs from its own pattern |
| `duplicates` | `SMF_ROUTE_DUPLICATE` | no two routes in one sibling group share the same pattern text |
| `depth` | `SMF_ROUTE_DEPTH` | the deepest eager nesting is at most `Limits.MAX_ROUTE_DEPTH` |

Pattern checks use `RoutePath.segmentsOf` and `RoutePath.parseSegment`. A malformed segment, which covers an unknown `<kind>`, an empty name, or an empty `:`, fails the `patterns` rule. Each failed rule reports its own code, so a caller can tell which property a table broke. The result is returned through `PuduLangValidator`; the module itself holds no state.

Lazy parents are still checked as routes: their own path, pattern, and redirect pass through the rules above. Their children are not part of the facts.

## Negative Logic (Prohibited Paths)

- Never build a lazy child table to validate it; a `loadChildren` loader runs only on a navigation that reaches it.
- Never merge sibling groups when checking duplicates; patterns under different parents never compete.
- Never report a failed rule under another rule's code.
- Never import `PuduLangSmf.Web.Router`; validation runs before any router exists.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why are lazy children not built to validate them?
  **A:** Building them would run their loaders during validation, which defeats lazy loading: a lazy subtree should cost nothing until a navigation first reaches it. Validation still covers the lazy parent itself. Matching enforces the same depth bound on a lazy subtree when a navigation enters it, so the depth limit holds without a build at mount time. _Rejected:_ building lazy children at mount time to widen the check.
- **Q:** Why is validation a separate module rather than part of `Web.Route`?
  **A:** Validation needs the validator and the pattern parser in `Web.RoutePath`. `Web.Route` stays a data module with constructors and no validator dependency. The facade keeps the `validateRoutes` name, so callers do not change.
- **Q:** Why is the duplicate check per sibling group?
  **A:** Matching compares a level's siblings only, and a parent matches only through a child. Two routes under different parents never compete for the same URL segment. _Rejected:_ a tree-wide uniqueness check, which would reject the same child pattern under two parents.
- **Q:** Why are typed parameter kinds checked at mount time?
  **A:** An unknown kind such as `:id<integer>` is a typo in the pattern. Without this check the route would never match and the failure would stay silent. Reporting it when the table mounts names the pattern at fault.
- **Q:** Why is depth a rule when matching already stops at the same bound?
  **A:** The eager depth is known at mount time, so a deep table is rejected up front with a named code. Matching still applies the bound to lazy subtrees, which are not measured here.

## Related

- [[src/PuduLangSmf/Web/Route]] — the route definitions this module validates.
- [[src/PuduLangSmf/Web/RoutePath]] — parses and splits the patterns checked here.
- [[src/PuduLangSmf/Core/Security]] — supplies `schema`, `check`, and `isSafeRoutePath`.
- [[src/PuduLangSmf/Constants/Limits]] — names `REST_SEGMENT` and `MAX_ROUTE_DEPTH`.

## Referenced by

[[src/PuduLangSmf]]
[[src/PuduLangSmf/Constants/Limits]]
[[src/PuduLangSmf/Core/Security]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/RoutePath]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf/Web/_MOC]]
