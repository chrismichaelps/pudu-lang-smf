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

Dispatches every validation call through a `const VALIDATORS: Map[SecurityContext, Validator.Validator[Subject]]` factory table. Each entry is built by `policyValidator` from a length bound, an allowlist pattern, a denylist pattern, and a shape predicate, and the rules run in order with `stopOnFirst`:

1. The raw value must be plain (`UrlShape.isPlain`): no surrounding whitespace and no hidden character. Failure code `<CODE>_HIDDEN`.
2. The raw value must satisfy the context's shape predicate. Failure code `<CODE>_SHAPE`.
3. The raw value must be within the length bound and must not match the denylist. Failure code `<CODE>_DENIED`.
4. The trimmed value must be non-empty, match the allowlist, and not match the denylist. Failure code `<CODE>_INVALID`.

Because rule 1 runs first, the trimmed value that the allowlist reads is the raw value itself, so the value that is validated is the value that is used. The shape predicates are `UrlShape.isPlain` for the text contexts, `UrlShape.isPublicTarget` for `HttpTargetContext`, and `UrlShape.isCustomElementName` for `SelectorContext`.

`RouteContext` also denies single and double dot segments, plain or `%2e`-encoded, when they are followed by `/`, `?`, `#`, or the end of the path, so `/.//evil.test` is refused. `AttrNameContext` denies `xmlns`, `xmlns:*`, `xml:base`, and every `data-smf-*` name, because a bound attribute must not forge a bridge sink, an action, or the state marker.

`sanitizeSelector` returns `Limits.FALLBACK_SELECTOR` (`"smf-host"`) for an unsafe selector, so a refused component still renders as a valid custom element. The module imports `PuduLangSmf.Constants.Limits` for that value.

`ATTR_SINK_CONTEXTS` maps security-sensitive attribute names to their value context: `UrlContext` for `href`, `src`, `xlink:href`, `action`, `poster`, `srcset`, `ping`, `data`, `cite`, `longdesc`, `codebase`, `manifest`, `icon`, `archive`, `classid`, `profile`, `usemap`, and `imagesrcset`; `StyleContext` for `style`; `DomIdContext` for `id` and `name`.

## Negative Logic (Prohibited Paths)

- Never allow `javascript:`, `vbscript:`, or `data:` URLs in links or host attributes.
- Never allow protocol-relative `//` URLs in route navigation or HTTP resource fetches.
- Never validate a value in one form and use it in another; a value with surrounding whitespace or a hidden character is refused rather than trimmed.
- Never allow a dot segment in a route path, plain or percent-encoded.
- Never bind `xmlns`, `xml:base`, or a `data-smf-*` attribute from component or template input.

## Grill Log

- **Q:** Why place security sanitizers in `Core.Security` (rank 1) instead of `Web`?
  **A:** Both `Resource.HttpResource` (rank 4) and `Web.*` (rank 6) need URL validation; placing it in `Core` keeps the dependency graph acyclic and pure. _Rejected:_ duplicating URL checks across `Resource` and `Web`.
- **Q:** Why does the handler denylist include `:`?
  **A:** The allow pattern accepts `:` in attribute names, so a denylist that left it out let handler-shaped names such as `onjavascript:` through; the denylist must cover every character the allow pattern accepts after `on`. Evidence: the security fuzz suite's handler property (`test/PuduLangSmf/SecurityFuzzTest.pudu`).
- **Q:** Why does `sanitizeSelector` return `smf-host` instead of `div` for an unsafe selector?
  **A:** The fallback is the host a refused component renders as, so it must pass the selector policy itself. `smf-host` is a hyphenated custom element name, so `sanitizeSelector` is closed and idempotent: applying it to its own output changes nothing. `div` is not a custom element name. The value lives in `Constants.Limits` as `FALLBACK_SELECTOR`. _Rejected:_ `div`.
- **Q:** Why must the raw value be plain instead of being trimmed and checked?
  **A:** A validator that trims before it checks can accept a value whose trimmed form it read, while the caller uses the untrimmed form, and a parser that strips a hidden character such as U+FEFF sees a third string. `trim` also leaves U+FEFF in place. Requiring the raw value to be plain removes the difference between the checked text and the used text, so the allowlist reads exactly what the caller receives. _Rejected:_ trimming the value before the check, which validates a string the caller never uses.

## Related

- [[src/PuduLangSmf/Core/Callback]] — `Mapper` for `check` selectors and predicates.
- [[src/PuduLangSmf/Core/UrlShape]] — supplies the plain-text, public-host, and custom-element shape predicates.
- [[src/PuduLangSmf/Constants/Limits]] — `FALLBACK_SELECTOR`, the host `sanitizeSelector` falls back to.
- [[src/PuduLangSmf/Resource/HttpResource]] — calls `isSafeHttpUrl` before every request.
- [[src/PuduLangSmf/Web/RouteCheck]] — validates route paths and redirect targets.
- [[src/PuduLangSmf/Web/Router]] — rejects unsafe navigation URLs.
- [[src/PuduLangSmf]] — the facade exposes `inspectSecurity`.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Constants/Limits]]
[[src/PuduLangSmf/Core/UrlShape]]
[[src/PuduLangSmf/Core/_MOC]]
[[src/PuduLangSmf/Resource/HttpResource]]
[[src/PuduLangSmf/Web/RouteCheck]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf]]
[[src/tools/SmfTest]]
[[src/tools/ErrorPagesTest]]
