---
type: module
path: "@root/src/PuduLangSmf/Web/Template.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.Template]
---

# PuduLangSmf.Web.Template

## Purpose

declarative HTML control flow (when, each with track key, switchOn, classMap)

## Interface

### Signatures

```pudu
export fn when(condition: Bool, thenNode: H.Node, elseNode: H.Node) -> H.Node
export fn showIf(condition: Bool, node: H.Node) -> H.Node
export type ItemRenderer[T] = fn(&T, Int) -> H.Node
export fn each[T](items: &Array[T], keyOf: KeyOf[T], renderItem: ItemRenderer[T], emptyNode: H.Node) -> Array[H.Node]
export fn switchOn(key: Str, branches: &Map[Str, Thunk[H.Node]], fallback: Thunk[H.Node]) -> H.Node
export fn letBind[T](value: T, render: Mapper[T, H.Node]) -> H.Node
export fn classMap(entries: &Array[(Str, Bool)]) -> Str
export fn attrIf(node: H.Node, condition: Bool, name: Str, value: Str) -> H.Node
```

## Algorithm

Implements `PuduLangSmf.Web.Template` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Template` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Template` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Related

- [[src/PuduLangSmf/Core/Callback]] — `KeyOf`, `Mapper`, and `Thunk` aliases.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Web/_MOC]]
