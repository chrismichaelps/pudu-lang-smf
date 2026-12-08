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

declarative validation of a route tree before a router mounts it: safe paths, well-formed patterns, safe redirects, unique sibling patterns, unshadowed parameter names, and a bounded depth

## Interface

### Signatures

```pudu
export fn validateRoutes(routes: &Array[Route.Route]) -> Validation.ValidationResult
```

## Algorithm

`validateRoutes` flattens the eager route tree into a facts record. The record holds every eagerly declared route at any depth, each group of sibling routes (the top level included as one group), the deepest eager nesting, where the top level counts as 1, and `chains`. Each chain lists the parameter names bound from the top level down to one route, so the shadowing rule can read a whole branch at once. Lazy children are skipped during the walk, so validating a table never runs a `loadChildren` loader.

The facts feed a `Security.schema` of six `Security.check` rules, evaluated in this order:

| Rule | Code | Passes when |
| --- | --- | --- |
| `paths` | `SMF_ROUTE_PATH` | every path is `"**"` or passes `Security.isSafeRoutePath` |
| `patterns` | `SMF_ROUTE_PARAM` | every pattern parses with known parameter kinds and identifier names, and `**` appears only as the last segment |
| `redirects` | `SMF_ROUTE_REDIRECT` | every redirect target is a safe route path and differs from its own pattern |
| `duplicates` | `SMF_ROUTE_DUPLICATE` | no two routes in one sibling group share the same pattern text |
| `shadowing` | `SMF_ROUTE_SHADOWED_PARAM` | no parameter name is bound twice along a single route path |
| `depth` | `SMF_ROUTE_DEPTH` | the deepest eager nesting is at most `Limits.MAX_ROUTE_DEPTH` |

The shadowing rule rejects a name bound twice along one path. This covers a repeat inside one pattern, such as `/a/:id/:id`, and a child that rebinds a name its parent binds. Siblings may reuse a name, because only one of them can match a given URL.

Pattern checks use `RoutePath.segmentsOf` and `RoutePath.parseSegment`. A malformed segment, which covers an unknown `<kind>`, an invalid parameter name, or an empty `:`, fails the `patterns` rule. Each failed rule reports its own code, and every code is a named constant from `Constants.Codes`, so a caller can tell which property a table broke. The result is returned through `PuduLangValidator`; the module itself holds no state.

Lazy parents are still checked as routes: their own path, pattern, and redirect pass through the rules above. Their children are not part of the facts.

## Negative Logic (Prohibited Paths)

- Never build a lazy child table to validate it; a `loadChildren` loader runs only on a navigation that reaches it.
- Never merge sibling groups when checking duplicates; patterns under different parents never compete.
- Never report a failed rule under another rule's code.
- Never spell a route code as a literal; use the named constant in `Constants.Codes`.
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
- **Q:** Why reject a parameter name bound twice on one path, but allow siblings to reuse it?
  **A:** Parameters accumulate down a branch into one map, so a second binding of the same name overwrites the first. A page would then read one value believing it was the other. Sibling routes never match the same URL together, so a shared name cannot collide. _Rejected:_ tree-wide name uniqueness, which would forbid `:id` in two unrelated routes that never compete.

## Related

- [[src/PuduLangSmf/Web/Route]] — the route definitions this module validates.
- [[src/PuduLangSmf/Web/RoutePath]] — parses and splits the patterns checked here.
- [[src/PuduLangSmf/Core/Security]] — supplies `schema`, `check`, and `isSafeRoutePath`.
- [[src/PuduLangSmf/Constants/Codes]] — supplies the six `SMF_ROUTE_*` codes this module reports.
- [[src/PuduLangSmf/Constants/Limits]] — names `REST_SEGMENT` and `MAX_ROUTE_DEPTH`.

## Referenced by

[[src/PuduLangSmf]]
[[src/PuduLangSmf/Constants/Codes]]
[[src/PuduLangSmf/Constants/Limits]]
[[src/PuduLangSmf/Core/Security]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/RoutePath]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf/Web/_MOC]]
