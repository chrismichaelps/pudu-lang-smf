---
type: module
path: "@root/src/PuduLangSmf/Web/NavFault.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.NavFault]
---

# PuduLangSmf.Web.NavFault

## Purpose

the numbered fault behind a navigation that did not commit

## Interface

### Signatures

```pudu
export fn of(outcome: &Router.NavOutcome) -> Option[Fault.Fault]
```

## Algorithm

Implements `PuduLangSmf.Web.NavFault` within its assigned pure dependency layer, preserving typed contracts and zero upward dependencies. `of` answers a navigation outcome with the fault it stands for, or with `None` when the navigation did not fail.

`of` matches the `NavOutcome` cases of `Web.Router`. `Navigated`, `Redirected`, and `Cancelled` answer `None`, because they committed, were diverted, or were cancelled by the caller. A `NotFound(path)` outcome becomes `RouteNotFound` with the path as detail. A `ResolveFailed(path, reason)` outcome becomes `ResolveFailed` with `path: reason` as detail.

A `GuardRejected(reason)` outcome goes through the private `REJECTIONS` table. The table lists the prefixes from `Constants.Limits` and the code each names: `REJECT_UNSAFE_URL` maps to `UnsafeNavigation`, `REJECT_REDIRECT_LOOP` to `RedirectLoop`, and `REJECT_NAVIGATION_FAILED` to `NavigationFailed`. When a reason starts with one of them, the rest of the reason becomes the detail. A reason that matches no prefix is a guard's refusal, so it becomes `GuardRejected` with the whole reason as detail. `REJECT_ENTER` and `REJECT_LEAVE` are not in the table, so their reasons, which carry the route path, stay `GuardRejected`.

## Negative Logic (Prohibited Paths)

- Never classify a `Cancelled` outcome as a fault; the caller asked for it.
- Never add a reject prefix to `REJECTIONS` without a catalogued code for it.
- Never read a reason past its prefix to decide the code.

## Grill Log

- **Q:** Why do outcomes stay strings and get classified afterwards?
  **A:** `NavOutcome` is released API, and matching code across the packages already reads its `GuardRejected(Str)` reason. Keeping the reason a string keeps that code working, and this module adds the numbered meaning on top without changing the type. _Rejected:_ a new outcome type with one case per fault, which would break every caller that matches `NavOutcome`.

## Related

- [[src/PuduLangSmf/Web/Router]] — produces the `NavOutcome` values that `of` classifies.
- [[src/PuduLangSmf/Core/Fault]] — the fault type and the rendering of its code.
- [[src/PuduLangSmf/Constants/Limits]] — the `REJECT_*` prefixes the table matches.
- [[src/PuduLangSmf/Constants/ErrorCatalog]] — the codes `of` returns.
- [[src/PuduLangSmf/Web/_MOC]] — the Web layer catalogue.

## Referenced by
[[src/PuduLangSmf/Core/Fault]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf/Constants/Limits]]
