---
type: module
path: "@root/src/PuduLangSmf/Store/Entities.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Store.Entities]
---

# PuduLangSmf.Store.Entities

## Purpose

normalized entity collection preserving insertion order

## Interface

### Signatures

```pudu
export type EntityCollection[T]
export fn empty[T]() -> EntityCollection[T]
export fn count[T](col: &EntityCollection[T]) -> Int
export fn has[T](col: &EntityCollection[T], id: Str) -> Bool
export fn get[T](col: &EntityCollection[T], id: Str) -> Option[T]
export fn upsert[T](col: &EntityCollection[T], id: Str, item: T) -> EntityCollection[T]
export fn upsertMany[T](col: &EntityCollection[T], entries: &Array[(Str, T)]) -> EntityCollection[T]
export fn patch[T](col: &EntityCollection[T], id: Str, transform: Transform[T]) -> EntityCollection[T]
export fn remove[T](col: &EntityCollection[T], id: Str) -> EntityCollection[T]
export fn all[T](col: &EntityCollection[T]) -> Array[T]
export fn filter[T](col: &EntityCollection[T], predicate: Predicate[T]) -> Array[T]
```

## Algorithm

Implements `PuduLangSmf.Store.Entities` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Store.Entities` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Store.Entities` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Referenced by

[[src/PuduLangSmf/Store/_MOC]]
