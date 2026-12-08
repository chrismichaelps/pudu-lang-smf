---
type: module
path: "@root/src/PuduLangSmf/Core/Epoch.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Epoch]
---

# PuduLangSmf.Core.Epoch

## Purpose

isolated lock-free reactive runtime holding epoch, node IDs, and dependency capture stack

## Interface

### Signatures

```pudu
export type ProducerRef
export type Runtime
export fn create() -> Runtime
export fn current(rt: &Runtime) -> Int
export fn bump(rt: &Runtime) -> Int
export fn allocId(rt: &Runtime) -> Int
export fn identity(rt: &Runtime) -> Int
export fn recordRead(rt: &Runtime, producer: ProducerRef) -> ()
export fn capture[T](rt: &Runtime, action: Thunk[T]) -> (T, Array[ProducerRef])
export fn untracked[T](rt: &Runtime, action: Thunk[T]) -> T
```

## Algorithm

Implements `PuduLangSmf.Core.Epoch` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

`capture` and `untracked` each push one entry onto `captureStack`, run their action, and pop the entry again. Before the push, each creates a private `CaptureScope` that records the stack length at entry. The scope's `Drop` pops every entry above that depth. Drop runs on normal return and while a panic unwinds, so a consumer that panics never leaves its frame on the stack for a later reader. A normal return pops its own entry first, so the scope then finds the stack already at its entry depth and does nothing.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.
- Never push a capture entry without a `CaptureScope` that records the depth before the push.

## Grill Log

- **Q:** What do the schedule fields on `Runtime` hold?
  **A:** `watchers` maps each effect id to its check thunk, guarded by `watchLock`. `holds` counts open batches and manual holds; the schedule runs only when it is zero. `flushing` is set to `1` while one caller drains the schedule, and `dirty` is set to `1` by every write until a drain pass clears it. The drain logic lives in `Core.Schedule`, so this module only stores the state. _Rejected:_ a separate schedule object, which would need its own handle and lifetime.

- **Q:** Why keep `PuduLangSmf.Core.Epoch` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Core.Epoch` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why are `bump` and `allocId` single atomic adds?
  **A:** Load-then-store let two concurrent writers stamp the same epoch and two producers share an ID. `Sync.atomicIntFetchAdd` makes each one step. _Rejected:_ guarding the counters with a mutex.
- **Q:** What happens to the capture stack when a consumer panics?
  **A:** `CaptureScope` pops the frames its scope pushed in `Drop`, and `Drop` runs while a panic unwinds. A consumer that panics therefore leaves no frame for a later reader on the same runtime. Only entries above the scope's own depth are removed, so a frame an enclosing consumer still needs stays. _Rejected:_ popping on each normal return path, which a panic skips.
- **Q:** Why does the scope record a depth instead of popping a single frame?
  **A:** A capture can contain nested captures or untracked scopes, and each one drops in turn when a panic unwinds through it. Popping to a recorded depth is idempotent: a scope that finds the stack already at its depth does nothing, so nested drops cannot remove a frame that belongs to an outer scope. _Rejected:_ a counter of open frames, which would need the same ordering rule and more state.
- **Q:** What is `identity` for?
  **A:** Keys for state shared across runtimes, such as a token's request hand-off, pair it with `allocId`. It is the handle number of the runtime's ID counter, distinct among live runtimes. _Rejected:_ a process-wide counter, which compile-time constants cannot open.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Related

- [[src/PuduLangSmf/Core/Schedule]] — drives the `watchers`, `holds`, `flushing`, and `dirty` fields.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]] · [[src/PuduLangSmf/Core/Schedule]] · [[src/PuduLangSmf/Signals/Computed]]
[[src/PuduLangSmf/App/PendingTasks]]
