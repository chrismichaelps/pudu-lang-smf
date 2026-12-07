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
export type ProvidedIn = Root | Environment | Feature | Transient
export type ProviderKind = UseValue | UseFactory | UseExisting | Multi
export type ResourceStatus = Idle | Loading | Reloading | Resolved | Failed | Local
export type ResourceSpec
export const RESOURCE_SPECS: Map[ResourceStatus, ResourceSpec]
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
- **Q:** Why were ScopeSpec, SCOPE_SPECS, scopeSpec, PROVIDER_LABELS, and providerLabel removed?
  **A:** They had no callers. Removed unused declarations, so every declaration in Core.Kind is used.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]]

