---
type: module
path: "@root/src/PuduLangSmf/Core/Background.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Background]
---

# PuduLangSmf.Core.Background

## Purpose

starts a thunk on its own thread and answers a future of its value, so slow work never blocks the caller

## Interface

### Signatures

```pudu
export fn run[T](action: Thunk[T]) -> Future.Future[T]
```

## Algorithm

`run` hands `action` to `Future.start`. When a thread starts, the caller receives that future unchanged. When no thread can start, `run` evaluates `action` on the calling thread, fulfils a fresh promise with the result, and returns it already settled. Every caller therefore gets a future, and the work runs exactly once in either case. `Resource.fetch` and `Router.navigateAsync` both start their work through this single path.

## Negative Logic (Prohibited Paths)

- Never discard the action's result or its failure; the future is the only channel back to the caller.
- Never start a second copy of the action when the first start fails.
- Never import effectful `Std.*` modules beyond the concurrency primitives needed to start a future.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why fall back to running the action on the caller when no thread can start?
  **A:** The alternative is to drop the work or fail the navigation or load that asked for it. Running inline keeps the outcome correct at the cost of blocking the caller for that one run, and that cost only appears when the runtime is out of threads. _Rejected:_ returning a failed future, which would turn a resource limit into a user-visible error.
- **Q:** Why does `run` take a `Thunk[T]` and not a `Callback`?
  **A:** The future must carry the action's value back to the caller, so the action produces a value. A `Callback` returns nothing and would leave the future with no result. _Rejected:_ a `Callback` that writes the result through a shared cell.
- **Q:** Why is the start path shared rather than repeated in each caller?
  **A:** `Resource` and `Router` both need the same fallback. One start path means the fallback behaviour cannot drift between them.

## Related

- [[src/PuduLangSmf/Web/Router]] — starts `navigateAsync` navigations through `run`.
- [[src/PuduLangSmf/Resource/Resource]] — starts background loads through `run`.
- [[src/PuduLangSmf/Core/Callback]] — supplies the `Thunk[T]` alias for `action`.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Core/_MOC]]
[[src/PuduLangSmf/Resource/Resource]]
[[src/PuduLangSmf/Web/Router]]
