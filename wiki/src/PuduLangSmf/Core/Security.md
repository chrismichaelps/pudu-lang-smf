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
export fn isSafeUrl(raw: Str) -> Bool
export fn sanitizeUrl(raw: Str) -> Str
export fn isSafeRoutePath(path: Str) -> Bool
export fn isSafeHttpUrl(url: Str) -> Bool
export fn isSafeComponentSelector(selector: Str) -> Bool
export fn sanitizeSelector(selector: Str) -> Str
export fn isSafeHostAttr(name: Str, value: Str) -> Bool
```

## Algorithm

Normalizes inputs by trimming and lowercasing before checking scheme allowlists, rejecting `javascript:`, `vbscript:`, `data:`, `file:`, protocol-relative `//`, `..` path traversal segments, inline `on*` event handler attributes, `srcdoc`, and `formaction`.

## Negative Logic (Prohibited Paths)

- Never allow `javascript:`, `vbscript:`, or `data:` URLs in links or host attributes.
- Never allow protocol-relative `//` URLs in route navigation or HTTP resource fetches.

## Grill Log

- **Q:** Why place security sanitizers in `Core.Security` (rank 1) instead of `Web`?
  **A:** Both `Resource.HttpResource` (rank 4) and `Web.*` (rank 6) need URL validation; placing it in `Core` keeps the dependency graph acyclic and pure. _Rejected:_ duplicating URL checks across `Resource` and `Web`.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]]
