---
type: module
path: "@root/src/PuduLangSmf/Web/Flow.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.Flow]
---

# PuduLangSmf.Web.Flow

## Purpose

template control-flow blocks: guarded branches (`guard`, `guardSome`, `orGuard`, `otherwise`, `end`), keyed repeats with slot context (`repeat`, `slotAt`, `orEmpty`, `end`), keyed choices (`choose`, `on`, `onAny`, `fallback`, `end`), and track-key diagnostics (`keyReport`, `validateKeys`)

## Interface

### Signatures

```pudu
export type Branch = { chosen: Option[Thunk[H.Node]] }
export type Slot = { index: Int, count: Int, first: Bool, last: Bool, even: Bool, odd: Bool }
export type SlotRenderer[T] = fn(&T, &Slot) -> H.Node
export type Repeat = { items: Array[H.Node], keys: Array[Str] }
export type Choice = { key: Str, chosen: Option[Thunk[H.Node]] }
export type KeyReport = { duplicates: Array[Str], empties: Int }
export trait Branching {
  fn orGuard(self: &Self, condition: Bool, render: Thunk[H.Node]) -> Self
  fn otherwise(self: &Self, render: Thunk[H.Node]) -> H.Node
  fn end(self: &Self) -> H.Node
}
export trait Repeating {
  fn orEmpty(self: &Self, render: Thunk[H.Node]) -> H.Node
  fn end(self: &Self) -> H.Node
}
export trait Choosing {
  fn on(self: &Self, value: Str, render: Thunk[H.Node]) -> Self
  fn onAny(self: &Self, values: Array[Str], render: Thunk[H.Node]) -> Self
  fn fallback(self: &Self, render: Thunk[H.Node]) -> H.Node
  fn end(self: &Self) -> H.Node
}
export fn guard(condition: Bool, render: Thunk[H.Node]) -> Branch
export fn guardSome[T](value: Option[T], render: Mapper[T, H.Node]) -> Branch
export fn slotAt(index: Int, count: Int) -> Slot
export fn repeat[T](items: &Array[T], keyOf: KeyOf[T], render: SlotRenderer[T]) -> Repeat
export fn keyReport(keys: &Array[Str]) -> KeyReport
export fn validateKeys(keys: &Array[Str]) -> Validation.ValidationResult
export fn choose(key: Str) -> Choice
```

## Algorithm

Every block is lazy. `guard` and `guardSome` store their branch as a thunk and run it only when the branch is the shown one; `orGuard` keeps the first branch whose guard held, so later guards are never evaluated once one has matched. `otherwise` and `end` close the block: a closed guarded block runs exactly one thunk, or none. `choose` follows the same rule for keyed cases: the key is compared against each case in order, the first match is kept, and later cases are ignored. `repeat` runs the slot renderer once per item in order, building each item's `H.Node` and its track key as it goes. `orEmpty` runs its fallback thunk only when the item list is empty.

Every block closes into one fragment node, which is an `H.Node` with an empty tag name. A fragment renders as its children, so a block sits anywhere a child node does and adds no element to the page. `repeat` tags each item with `data-smf-key` from `Limits.ATTR_KEY`, which the keyed patcher reads to match items across renders.

`slotAt` derives the `Slot` flags from the index and the count: `first` and `last` mark the edges, and `even` and `odd` mark the parity of the index. `keyReport` walks the keys once, counting empty keys and recording each repeated key once in first-seen order. `validateKeys` runs that report through a `Security.schema` with two checks: duplicate keys fail with `Codes.FLOW_DUPLICATE_KEY`, and empty keys fail with `Codes.FLOW_EMPTY_KEY`. Rendering never calls the validator; a caller runs `validateKeys` where a failure should stop the work.

## Negative Logic (Prohibited Paths)

- Never build a branch, case, or empty block's node outside its thunk; an eager node argument defeats the laziness every block depends on.
- Never render a repeat item without its track key; `repeat` always tags the item, and keyed patching depends on the tag.
- Never make `validateKeys` a precondition of rendering; rendering stays total and only the caller decides whether a duplicate or empty key fails.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why lazy thunks instead of prebuilt nodes?
  **A:** A thunk runs only when its branch is shown, so work and signal reads inside hidden branches never happen. A hidden list of ten thousand rows costs nothing. _Rejected:_ eager node arguments, which build every branch on every render before the condition is read.
- **Q:** Why chained trait methods instead of nested combinator calls?
  **A:** A chain reads in the order the page is laid out: the guard, its branches, then the closing fallback. Each method returns the same block type, so the chain stays flat. _Rejected:_ nested combinator calls, which read inside out, and a map built per render, which allocates for every case even when one is shown.
- **Q:** Why are choice keys strings?
  **A:** A closed union of keys belongs in `match`, which the compiler checks for exhaustiveness. A choice is for keys that come from data at run time, such as a route name or a form value, and a string needs no equality bound on a generic key type. _Rejected:_ a generic key type with an equality bound, which would push that bound onto every caller.
- **Q:** Why is key validation separate from rendering?
  **A:** Rendering stays total, so a page with a bad key still renders. A build or a test decides whether a duplicate fails it, and that decision belongs to the caller. _Rejected:_ failing inside `repeat`, which would make a rendering call return an error type on every page.

## Related

- [[src/PuduLangSmf/Web/Template]] — the eager helpers this module replaces, and the template module that imports it.
- [[src/PuduLangSmf/Constants/Codes]] — `FLOW_DUPLICATE_KEY` and `FLOW_EMPTY_KEY`.
- [[src/PuduLangSmf/Constants/Limits]] — `ATTR_KEY`, the attribute that carries a track key.
- [[src/PuduLangSmf/Core/Callback]] — `KeyOf`, `Mapper`, and `Thunk` aliases.

## Referenced by

[[src/PuduLangSmf/Web/Template]]
[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf/Constants/Codes]]
[[src/PuduLangSmf/Constants/Limits]]
