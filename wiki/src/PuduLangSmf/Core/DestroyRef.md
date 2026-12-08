---
type: module
path: "@root/src/PuduLangSmf/Core/DestroyRef.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.DestroyRef]
---

# PuduLangSmf.Core.DestroyRef

## Purpose

scoped lifecycle teardown registry for injectors, effects, and resources

## Interface

### Signatures

```pudu
export type DestroyRef
export const RAN_IMMEDIATELY: Int
export fn create() -> DestroyRef
export fn register(ref: &DestroyRef, cleanup: Callback) -> Int
export fn onDestroy(ref: &DestroyRef, cleanup: Callback) -> ()
export fn unregister(ref: &DestroyRef, id: Int) -> ()
export fn hookCount(ref: &DestroyRef) -> Int
export fn destroy(ref: &DestroyRef) -> ()
export fn isDestroyed(ref: &DestroyRef) -> Bool
```

## Algorithm

Hooks are stored as `(id, callback)` pairs with a monotonically increasing ID. Every read-modify-write of the state runs under the registry's mutex. `register` returns the hook ID, or runs the cleanup immediately and returns `RAN_IMMEDIATELY` once destroyed. `unregister` drops a hook by ID. `destroy` takes the hook list under the lock, marks the registry destroyed, then runs hooks outside the lock in reverse registration order, so a hook may call `unregister` on the same registry without deadlocking.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Core.DestroyRef` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Core.DestroyRef` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why can hooks be unregistered?
  **A:** A child injector registers a cascade hook on its parent. Without removal, every destroyed child kept its hook in the parent until the parent itself died, so long-lived environments accumulated one hook per route activation. The child now unregisters its cascade hook when it is destroyed. _Rejected:_ checking `isDestroyed` inside the hook, which still retains the closure.
- **Q:** Why run hooks outside the lock?
  **A:** Hooks call back into other registries, including the one being destroyed; running them under the lock would deadlock. _Rejected:_ a re-entrant lock.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]]
[[src/PuduLangSmf/App/Application]]
[[src/PuduLangSmf/App/RenderHooks]]
