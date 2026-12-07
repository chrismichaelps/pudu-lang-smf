---
type: module
path: "@root/src/PuduLangSmf/Core/Schedule.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Schedule]
---

# PuduLangSmf.Core.Schedule

## Purpose

runs a runtime's watched effects after signal writes, with batching, manual holds, and a pass limit

## Interface

### Signatures

```pudu
export fn watch(rt: &Epoch.Runtime, id: Int, check: Thunk[Bool]) -> ()
export fn unwatch(rt: &Epoch.Runtime, id: Int) -> ()
export fn changed(rt: &Epoch.Runtime) -> ()
export fn batch[T](rt: &Epoch.Runtime, action: Thunk[T]) -> T
export fn hold(rt: &Epoch.Runtime) -> ()
```

## Algorithm

A signal write that changes a value calls `changed` after its lock is released. `changed` sets the runtime's `dirty` flag and then calls `settle`, which runs the schedule unless a batch or hold is open (`holds` is above zero).

Only one caller drains the schedule at a time. `settle` claims `flushing` with a compare-and-swap from `0` to `1`; a caller that loses the claim returns, and the running drain picks up its write. A write made while a drain is running (an effect writing a signal) only sets `dirty`. Each drain pass clears `dirty` with an atomic swap, runs every watched effect's check in creation (id) order, and repeats while `dirty` is set. A pass count bounded by `Limits.MAX_EFFECT_PASSES` stops a loop in which an effect keeps writing what it reads; the remaining dirty state waits for the next write. When the drain releases `flushing`, `settle` checks `dirty` again, so a write missed while another caller was finishing is retried.

`batch` increments `holds`, runs the action, decrements `holds`, and then settles once. Only the outermost batch settles, because inner batches see a non-zero `holds`. `hold` increments `holds` without a matching decrement; `TestBed.configure` uses it so that effects run only when `TestBed.flush` asks.

`watch` and `unwatch` edit the runtime's `watchers` map under `watchLock`. Each entry is a check thunk supplied by `Effect.create`, which re-runs the effect when its recorded dependency versions changed.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.
- Never run a watched check outside `pass`; a write does not run effects directly.
- Never raise the pass limit to remove the bound; an effect that writes its own dependency must stop at the limit.

## Grill Log

- **Q:** Why settle synchronously after a write instead of queueing the work for a later turn?
  **A:** A pure library has no event loop to defer onto. Running the schedule inside the write makes the order deterministic: when `set` returns, every effect that depends on the value has run, and effects run in creation order. _Rejected:_ a deferred queue, which needs a host scheduler and makes the order depend on when that scheduler runs.
- **Q:** Why check every watched effect instead of keeping reverse dependency edges from signals to effects?
  **A:** Version stamps already make a check a cheap comparison of recorded versions. Reverse edges would need bookkeeping on every read and every re-run, and the cost would fall on code that never writes. _Rejected:_ per-signal subscriber lists, which add work to each read.
- **Q:** Why does the drain stop after a pass limit instead of looping until clean?
  **A:** An effect that writes a signal it also reads would otherwise spin forever. The drain stops at `Limits.MAX_EFFECT_PASSES` and leaves `dirty` set, so the next write resumes the drain. _Rejected:_ throwing an error from inside a write, since a write has no caller prepared to handle it.
- **Q:** Why does `TestBed` hold the schedule rather than rely on the default settle?
  **A:** A held runtime runs effects only when the test calls `TestBed.flush`, so a test can count how many effects re-ran at each step. Automatic settling would make those counts depend on the order of writes inside the test. _Rejected:_ asserting on counts after automatic runs, which hides the step at which an effect ran.

## Related

- [[src/PuduLangSmf/Core/Epoch]] — holds the `watchers`, `watchLock`, `holds`, `flushing`, and `dirty` fields this module drives.
- [[src/PuduLangSmf/Signals/Signal]] — calls `changed` after a value-changing write.
- [[src/PuduLangSmf/Signals/Linked]] — calls `changed` after a value-changing `set`.
- [[src/PuduLangSmf/Signals/Effect]] — registers each effect through `watch` and removes it through `unwatch`.
- [[src/PuduLangSmf/Testing/TestBed]] — calls `hold` on its environment and flushes effects deterministically.
- [[src/PuduLangSmf/Constants/Limits]] — `MAX_EFFECT_PASSES` bounds the drain.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]]
[[src/PuduLangSmf/Core/Epoch]]
[[src/PuduLangSmf/Signals/Signal]]
[[src/PuduLangSmf/Signals/Linked]]
[[src/PuduLangSmf/Signals/Effect]]
[[src/PuduLangSmf/Testing/TestBed]]
[[src/PuduLangSmf/Constants/Limits]]
[[src/PuduLangSmf]]
