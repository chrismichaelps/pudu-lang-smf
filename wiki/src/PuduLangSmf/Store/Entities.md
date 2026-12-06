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

normalized O(1) entity collection preserving insertion order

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
export fn patch[T](col: &EntityCollection[T], id: Str, transform: fn(T) -> T) -> EntityCollection[T]
export fn remove[T](col: &EntityCollection[T], id: Str) -> EntityCollection[T]
export fn all[T](col: &EntityCollection[T]) -> Array[T]
export fn filter[T](col: &EntityCollection[T], predicate: fn(&T) -> Bool) -> Array[T]
```

## Algorithm

Implements `PuduLangSmf.Store.Entities` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Store.Entities` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Store.Entities` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Store/_MOC]]
