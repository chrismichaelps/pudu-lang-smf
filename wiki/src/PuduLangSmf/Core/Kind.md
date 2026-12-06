---
type: module
path: "@root/src/PuduLangSmf/Core/Kind.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Kind]
---

# PuduLangSmf.Core.Kind

## Purpose

closed Kind sum types and const factory tables across SMF

## Interface

### Signatures

```pudu
export type EqualityKind
export type ProvidedIn
export type ProviderKind
export type ResourceStatus
export type ScopeSpec
export type ResourceSpec
export const SCOPE_SPECS: Map[ProvidedIn, ScopeSpec]
export const PROVIDER_LABELS: Map[ProviderKind, Str]
export const RESOURCE_SPECS: Map[ResourceStatus, ResourceSpec]
export fn scopeSpec(scopeKind: ProvidedIn) -> ScopeSpec
export fn providerLabel(kind: ProviderKind) -> Str
export fn resourceSpec(status: ResourceStatus) -> ResourceSpec
```

## Algorithm

Implements `PuduLangSmf.Core.Kind` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Core.Kind` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Core.Kind` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]]
