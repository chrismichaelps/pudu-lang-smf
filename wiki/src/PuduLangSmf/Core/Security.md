---
type: module
path: "@root/src/PuduLangSmf/Core/Security.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Security]
---

# PuduLangSmf.Core.Security

## Purpose

Pure URL, route, HTTP target, and host-attribute sanitizers defending against XSS, open redirects, path traversal, and protocol-relative token leakage.

## Interface

### Signatures

```pudu
export type SecurityContext
export fn schema[T](rules: Array[Rule.Rule[T]]) -> Validator.Validator[T]
export fn check[T, V](name: Str, select: Mapper[T, V], predicate: Mapper[V, Bool], code: Str, message: Str) -> Rule.Rule[T]
export fn inspect(ctx: SecurityContext, raw: Str) -> Validation.ValidationResult
export fn validate(ctx: SecurityContext, raw: Str) -> Bool
export fn isSafeUrl(raw: Str) -> Bool
export fn sanitizeUrl(raw: Str) -> Str
export fn isSafeRoutePath(path: Str) -> Bool
export fn isSafeHttpUrl(url: Str) -> Bool
export fn isSafeComponentSelector(selector: Str) -> Bool
export fn sanitizeSelector(selector: Str) -> Str
export fn isSafeHostAttr(name: Str, value: Str) -> Bool
```

## Algorithm

Dispatches every validation call through a `const POLICIES: Map[SecurityContext, Policy]` factory table of compiled linear-time `Std.Regex` allow/deny patterns and length bounds, plus `const ATTR_SINK_CONTEXTS` mapping security-sensitive attribute names to their value context (`UrlContext`, `StyleContext`, `DomIdContext`).

## Negative Logic (Prohibited Paths)

- Never allow `javascript:`, `vbscript:`, or `data:` URLs in links or host attributes.
- Never allow protocol-relative `//` URLs in route navigation or HTTP resource fetches.

## Grill Log

- **Q:** Why place security sanitizers in `Core.Security` (rank 1) instead of `Web`?
  **A:** Both `Resource.HttpResource` (rank 4) and `Web.*` (rank 6) need URL validation; placing it in `Core` keeps the dependency graph acyclic and pure. _Rejected:_ duplicating URL checks across `Resource` and `Web`.
- **Q:** Why does the handler denylist include `:`?
  **A:** The allow pattern accepts `:` in attribute names, so a denylist that left it out let handler-shaped names such as `onjavascript:` through; the denylist must cover every character the allow pattern accepts after `on`. Evidence: the security fuzz suite's handler property (`test/PuduLangSmf/SecurityFuzzTest.pudu`).

## Related

- [[src/PuduLangSmf/Core/Callback]] — `Mapper` for `check` selectors and predicates.
- [[src/PuduLangSmf/Web/RouteCheck]] — validates route paths and redirect targets.
- [[src/PuduLangSmf/Web/Router]] — rejects unsafe navigation URLs.
- [[src/PuduLangSmf]] — the facade exposes `inspectSecurity`.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Core/_MOC]]
[[src/PuduLangSmf/Web/RouteCheck]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf]]
[[src/tools/SmfTest]]
