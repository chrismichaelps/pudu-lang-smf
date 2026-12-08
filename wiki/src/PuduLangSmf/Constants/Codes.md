---
type: module
path: "@root/src/PuduLangSmf/Constants/Codes.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Constants.Codes]
---

# PuduLangSmf.Constants.Codes

## Purpose

stable diagnostic codes reported by template control flow and route validation, as documented consts; the numbered catalogue is `Constants.ErrorCatalog`

## Interface

### Signatures

```pudu
export const FLOW_DUPLICATE_KEY: Str
export const FLOW_EMPTY_KEY: Str
export const ROUTE_PATH: Str
export const ROUTE_PARAM: Str
export const ROUTE_REDIRECT: Str
export const ROUTE_DUPLICATE: Str
export const ROUTE_DEPTH: Str
export const ROUTE_SHADOWED_PARAM: Str
```

## Algorithm

Implements `PuduLangSmf.Constants.Codes` within its assigned pure dependency layer, preserving typed contracts and zero upward dependencies. `FLOW_DUPLICATE_KEY` (`"SMF_FLOW_DUPLICATE_KEY"`) names a repeat block whose two items produced the same track key. `FLOW_EMPTY_KEY` (`"SMF_FLOW_EMPTY_KEY"`) names a repeat block that produced an empty track key. `Web.Flow.validateKeys` attaches these codes to its failures, so a caller matches a code string instead of a message. The dependency resolution and service layer codes were removed before release; `Di.Diagnostics` reports those errors through the numbered catalogue instead.

The six route codes name the failures reported by `Web.RouteCheck.validateRoutes`, one per rule. `ROUTE_PATH` (`"SMF_ROUTE_PATH"`) marks an unsafe path. `ROUTE_PARAM` (`"SMF_ROUTE_PARAM"`) marks a malformed pattern, meaning an unknown parameter kind, an invalid parameter name, or a misplaced `**`. `ROUTE_REDIRECT` (`"SMF_ROUTE_REDIRECT"`) marks an unsafe redirect target or a redirect to its own pattern. `ROUTE_DUPLICATE` (`"SMF_ROUTE_DUPLICATE"`) marks two siblings with one pattern. `ROUTE_DEPTH` (`"SMF_ROUTE_DEPTH"`) marks a tree nested past the depth limit. `ROUTE_SHADOWED_PARAM` (`"SMF_ROUTE_SHADOWED_PARAM"`) marks a parameter name bound twice along one route path.

## Negative Logic (Prohibited Paths)

- Never spell a diagnostic code as a literal at a call site; use the named constant.
- Never change the text of a code once released; tooling matches the string.

## Grill Log

- **Q:** Why keep diagnostic codes in their own constants module?
  **A:** A code is matched by whoever reads the diagnostic, so the code and the check that raises it must share one spelling. A module of named consts keeps both in step. _Rejected:_ free string literals at each check, which let a typo split one code into two.
- **Q:** Why prefix every code with the component name?
  **A:** The prefix tells a reader which layer raised the failure without opening the source. _Rejected:_ bare names such as `DUPLICATE_KEY`, which collide across modules.

## Related

- [[src/PuduLangSmf/Web/Flow]] — raises both codes from `validateKeys`.
- [[src/PuduLangSmf/Web/RouteCheck]] — reports the six route codes from `validateRoutes`.
- [[src/PuduLangSmf/Constants/ErrorCatalog]] — the numbered errors that replaced the removed dependency codes.

## Referenced by

[[src/PuduLangSmf/Constants/_MOC]]
[[src/PuduLangSmf/Web/Flow]]
[[src/PuduLangSmf/Web/RouteCheck]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Di/Diagnostics]]
[[src/PuduLangSmf/Constants/ErrorCatalog]]
