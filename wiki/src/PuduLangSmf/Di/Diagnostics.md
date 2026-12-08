---
type: module
path: "@root/src/PuduLangSmf/Di/Diagnostics.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Di.Diagnostics]
---

# PuduLangSmf.Di.Diagnostics

## Purpose

stable text for dependency resolution errors

## Interface

### Signatures

```pudu
export fn describe(err: &Injector.DiError) -> Str
```

## Algorithm

Implements `PuduLangSmf.Di.Diagnostics` within its assigned pure dependency layer, preserving typed contracts and zero upward dependencies. `describe` takes a `DiError` from `Di.Injector` and returns one line of text from a single match over its three cases. Each case prefixes the text with a code from `Constants.Codes`: `Codes.DI_NOT_FOUND` for `NotFound(id)`, which renders the token id; `Codes.DI_CYCLE` for `Cycle(path)`, which joins the path with `" -> "`, so `[a, b, a]` renders as `SMF_DI_CYCLE: a -> b -> a`; and `Codes.DI_DESTROYED` for `Destroyed(name)`, which renders the injector name. The module holds no state and calls no effectful `Std.*` module.

## Negative Logic (Prohibited Paths)

- Never spell a code literal in this module; use the named constants from `Constants.Codes`.
- Never change the text format of a released case; tooling matches the code prefix and the separator.
- Never render an error by reading the injector; `describe` sees only the `DiError` it is given.

## Grill Log

- **Q:** Why does each text start with a code rather than a plain sentence?
  **A:** Tooling matches the code, so it stays fixed for every release; humans read the rest of the line, which can change wording without breaking a match. _Rejected:_ plain sentences, which leave tooling to parse English.

## Related

- [[src/PuduLangSmf/Di/Injector]] — defines the `DiError` cases that `describe` renders.
- [[src/PuduLangSmf/Constants/Codes]] — the `DI_NOT_FOUND`, `DI_CYCLE`, and `DI_DESTROYED` codes.

## Referenced by

[[src/PuduLangSmf/Di/_MOC]]
[[src/PuduLangSmf/Di/Injector]]
