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

stable diagnostic codes reported by template control flow and dependency resolution, as documented consts

## Interface

### Signatures

```pudu
export const FLOW_DUPLICATE_KEY: Str
export const FLOW_EMPTY_KEY: Str
export const DI_NOT_FOUND: Str
export const DI_CYCLE: Str
export const DI_DESTROYED: Str
```

## Algorithm

Implements `PuduLangSmf.Constants.Codes` within its assigned pure dependency layer, preserving typed contracts and zero upward dependencies. `FLOW_DUPLICATE_KEY` (`"SMF_FLOW_DUPLICATE_KEY"`) names a repeat block whose two items produced the same track key. `FLOW_EMPTY_KEY` (`"SMF_FLOW_EMPTY_KEY"`) names a repeat block that produced an empty track key. `Web.Flow.validateKeys` attaches these codes to its failures, so a caller matches a code string instead of a message. `DI_NOT_FOUND` (`"SMF_DI_NOT_FOUND"`), `DI_CYCLE` (`"SMF_DI_CYCLE"`), and `DI_DESTROYED` (`"SMF_DI_DESTROYED"`) name the three `Di.Injector.DiError` cases; `Diagnostics.describe` prefixes its text with them.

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

## Referenced by

[[src/PuduLangSmf/Constants/_MOC]]
[[src/PuduLangSmf/Web/Flow]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Di/Diagnostics]]
