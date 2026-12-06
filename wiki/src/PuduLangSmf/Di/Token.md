---
type: module
path: "@root/src/PuduLangSmf/Di/Token.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Di.Token]
---

# PuduLangSmf.Di.Token

## Purpose

typed tree-shakable InjectionToken and resolution InjectOptions

## Interface

### Signatures

```pudu
export type InjectionToken
export type InjectOptions
export fn create(id: Str, label: Str) -> InjectionToken
export fn withFactory(id: Str, label: Str, providedIn: Kind.ProvidedIn, factory: fn() -> Str) -> InjectionToken
export fn multi(id: Str, label: Str) -> InjectionToken
export fn defaultOptions() -> InjectOptions
export fn optional() -> InjectOptions
export fn selfOnly() -> InjectOptions
export fn skipSelf() -> InjectOptions
export fn hostOnly() -> InjectOptions
```

## Algorithm

Implements `PuduLangSmf.Di.Token` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Di.Token` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Di.Token` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Di/_MOC]]
