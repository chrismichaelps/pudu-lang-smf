---
type: module
path: "@root/src/PuduLangSmf/App/RenderHooks.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.App.RenderHooks]
---

# PuduLangSmf.App.RenderHooks

## Purpose

callbacks that run after a render, phase by phase: every hook's early reads, then every write, the combined phase, and the late reads

## Interface

### Signatures

```pudu
export type RenderSpec = { steps: Array[(Kind.RenderPhase, Callback)] }
export type RenderHooks = { state: Sync.Cell[HookState], lock: Sync.Mutex }
export type AfterRenderRef = { id: Int, hooks: RenderHooks }
export trait Phasing
export fn phases() -> RenderSpec
export fn single(run: Callback) -> RenderSpec
export fn phaseLabels(spec: &RenderSpec) -> Array[Str]
export fn create() -> RenderHooks
export fn afterEveryRender(hooks: &RenderHooks, spec: RenderSpec) -> AfterRenderRef
export fn afterNextRender(hooks: &RenderHooks, spec: RenderSpec) -> AfterRenderRef
export fn remove(ref: &AfterRenderRef) -> ()
export fn bindTo(ref: &AfterRenderRef, owner: &DestroyRef.DestroyRef) -> ()
export fn count(hooks: &RenderHooks) -> Int
export fn flush(hooks: &RenderHooks) -> Int
```

## Algorithm

Each hook is a `RenderSpec`: an ordered list of steps, each a phase from `Kind.RenderPhase` paired with a callback. The `Phasing` trait adds steps by phase: `earlyRead`, `write`, `mixedReadWrite`, and `read`. `phases` starts an empty spec and `single` builds a spec with one combined-phase step. Running phases across all hooks, rather than hook by hook, keeps every read of a phase ahead of the next phase's writes.

`register` gives the hook an ID and files each step into the bucket for its phase, so a flush needs no sorting. `afterEveryRender` registers a hook that stays until removed, and `afterNextRender` registers a hook that runs once. Each returns an `AfterRenderRef`. `remove` drops the hook's ID from the live set, so its filed steps stop running at once, and the next flush prunes them. `bindTo` removes the hook when a `DestroyRef` is destroyed.

`flush` claims the buckets under the lock and marks the registry as flushing, then runs the claimed steps phase by phase in `Kind.RENDER_PHASES` order. One-shot steps are unregistered at the claim. A step whose hook was removed by an earlier callback in the same flush is skipped. The flush releases its claim at the end and returns the number of callbacks that ran. A flush started while another is running returns `0`. `phaseLabels` returns the phase names of a spec in step order, and `count` returns the number of registered hooks.

## Negative Logic (Prohibited Paths)

- Never read layout inside a `write` step; a write step must not read layout, which is the purpose of the phase split.
- Never start a flush from inside a callback expecting it to run; a nested flush returns `0`.
- Never register a hook that must outlive its owner without `bindTo`.
- Never mutate the buckets directly; they are changed only by registration, removal, and the flush claim.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why are steps filed into per-phase buckets at registration?
  **A:** The flush makes one pass per phase over that phase's entries. Sorting work happens once at registration rather than on every flush. _Rejected:_ walking every hook's steps for every phase on each flush.
- **Q:** Why does a nested flush return 0?
  **A:** A hook that triggers a flush must not cause hooks to run again in the middle of a pass. Returning `0` leaves the running pass alone.
- **Q:** Why do hooks registered during a flush wait for the next one?
  **A:** The flush claims the buckets before it runs any step, so new hooks land in fresh buckets and run on the next flush, never in the pass that is already underway.
- **Q:** Why does removal mark a live set rather than rebuild the buckets?
  **A:** Removal touches one entry in the live set. The buckets are pruned at the next claim, so removal costs the same whatever the number of steps filed.
- **Q:** Why bind a hook to a DestroyRef?
  **A:** A component's hooks end with the component. Tying the hook to the component's destroy reference removes it when the component is destroyed, so no hook outlives its owner.

## Related

- [[src/PuduLangSmf/Core/Kind]] — the `RenderPhase` sum and the `RENDER_PHASES` order.
- [[src/PuduLangSmf/Core/DestroyRef]] — the lifecycle registry `bindTo` attaches a hook to.
- [[src/PuduLangSmf/App/Application]] — drains these hooks on each tick.
- [[src/PuduLangSmf/App/_MOC]] — the App layer catalogue.

## Referenced by
[[src/PuduLangSmf/App/Application]]
[[src/PuduLangSmf/App/_MOC]]
[[src/examples/AppLifecycle]]
[[src/PuduLangSmf/App/Services]]
