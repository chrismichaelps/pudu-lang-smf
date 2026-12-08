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

template helpers: scoped bindings, class maps, guarded attributes, and the eager control flow that `Flow` blocks replace

## Interface

### Signatures

```pudu
@deprecated("0.1.1", "Both nodes are built before the condition is read. Guarded blocks build only the branch they show.")
@use_instead("PuduLangSmf.Web.Flow.guard")
export fn when(condition: Bool, thenNode: H.Node, elseNode: H.Node) -> H.Node
@deprecated("0.1.1", "The node is built even when it is hidden. Guarded blocks build only the branch they show.")
@use_instead("PuduLangSmf.Web.Flow.guard")
export fn showIf(condition: Bool, node: H.Node) -> H.Node
export type ItemRenderer[T] = fn(&T, Int) -> H.Node
@deprecated("0.1.1", "Items render without their slot context and return a bare array. Repeat blocks add the slot and close into one node.")
@use_instead("PuduLangSmf.Web.Flow.repeat")
export fn each[T](
  items: &Array[T],
  keyOf: KeyOf[T],
  renderItem: ItemRenderer[T],
  emptyNode: H.Node
) -> Array[H.Node]
@deprecated("0.1.1", "Cases need a map built for every render. Keyed choices chain their cases directly.")
@use_instead("PuduLangSmf.Web.Flow.choose")
export fn switchOn(key: Str, branches: &Map[Str, Thunk[H.Node]], fallback: Thunk[H.Node]) -> H.Node
export fn letBind[T](value: T, render: Mapper[T, H.Node]) -> H.Node
export fn classMap(entries: &Array[(Str, Bool)]) -> Str
export fn attrIf(node: H.Node, condition: Bool, name: Str, value: Str) -> H.Node
```

## Algorithm

Implements `PuduLangSmf.Web.Template` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

The four eager helpers `when`, `showIf`, `each`, and `switchOn` are deprecated as of 0.1.1. Each carries a `@deprecated` note with the reason and a `@use_instead` line naming its replacement in `Web.Flow`, so a caller sees the warning and the replacement at the call site. The helpers keep their behaviour until removal. `letBind`, `classMap`, and `attrIf` are not deprecated.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.
- Never remove a deprecated helper in a minor release; removal waits for a major version.
- Never add a new call to a deprecated helper inside the library; new code uses `Web.Flow`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Template` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Template` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.
- **Q:** Why deprecate `when`, `showIf`, `each`, and `switchOn` rather than remove them?
  **A:** The helpers shipped in 0.1.0, so existing callers depend on them. Deprecation keeps their code compiling and gives each caller a warning that names the replacement in `Web.Flow`. _Rejected:_ deleting public API in a minor release, which breaks every caller at once.

## Related

- [[src/PuduLangSmf/Core/Callback]] — `KeyOf`, `Mapper`, and `Thunk` aliases.
- [[src/PuduLangSmf/Web/Flow]] — the guarded, repeat, and choice blocks that replace the deprecated helpers.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf/Web/Flow]]
