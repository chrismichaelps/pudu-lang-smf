---
type: module
path: "@root/src/PuduLangSmf/Resource/Resource.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Resource.Resource]
---

# PuduLangSmf.Resource.Resource

## Purpose

declarative 6-state reactive ResourceRef[T] with resilience and stale guards

## Interface

### Signatures

```pudu
export type Snapshot[T]
export type ResourceRef[T]
export fn create[T](rt: &Epoch.Runtime, name: Str) -> ResourceRef[T]
export fn beginLoad[T](res: &ResourceRef[T]) -> Int
export fn resolve[T](res: &ResourceRef[T], tokenGen: Int, data: T) -> Bool
export fn fail[T](res: &ResourceRef[T], tokenGen: Int, message: Str) -> Bool
export fn load[T](res: &ResourceRef[T], loader: Thunk[Result[T, Str]]) -> ()
export fn loadResilient[T](res: &ResourceRef[T], pipeline: &ResiliencePipeline.Pipeline[T, Str], loader: Mapper[ResilienceContext.Context, Result[T, Str]]) -> ()
export fn setLocal[T](res: &ResourceRef[T], nextVal: T) -> ()
export fn value[T](res: &ResourceRef[T]) -> Option[T]
export fn status[T](res: &ResourceRef[T]) -> Kind.ResourceStatus
export fn error[T](res: &ResourceRef[T]) -> Option[Str]
export fn hasValue[T](res: &ResourceRef[T]) -> Bool
export fn isLoading[T](res: &ResourceRef[T]) -> Bool
```

## Algorithm

Implements `PuduLangSmf.Resource.Resource` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Resource.Resource` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Resource.Resource` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Referenced by

[[src/PuduLangSmf/Resource/_MOC]]

