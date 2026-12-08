---
type: module
path: "@root/src/PuduLangSmf/App/PendingTasks.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.App.PendingTasks]
---

# PuduLangSmf.App.PendingTasks

## Purpose

outstanding work an application waits on before it counts as stable, exposed as a reactive count

## Interface

### Signatures

```pudu
export type PendingTasks = { count: Signal.WritableSignal[Int], state: Sync.Cell[TaskState], lock: Sync.Mutex }
export fn create(rt: &Epoch.Runtime) -> PendingTasks
export fn add(tasks: &PendingTasks) -> Callback
export fn run[T](tasks: &PendingTasks, work: Thunk[T]) -> T
export fn pending(tasks: &PendingTasks) -> Int
export fn isStable(tasks: &PendingTasks) -> Bool
export fn count(tasks: &PendingTasks) -> Signal.Signal[Int]
export fn opener(tasks: &PendingTasks) -> Opener
export fn whenStable(tasks: &PendingTasks) -> Future.Future[()]
export fn waitStable(tasks: &PendingTasks, millis: Int) -> Bool
```

## Algorithm

`create` builds a registry with no open tasks and a count signal starting at zero. `add` opens a task under the lock, pushes its ID onto the open list, and publishes the new open count to the signal. It returns a closer, a callback that removes the task from the open list and republishes the count. Closing a task that is already closed changes nothing, so the closer is idempotent.

`run` opens a task, runs a thunk, closes the task after the thunk returns, and returns the thunk's value. `pending` reads the open count without tracking, and `isStable` is true when that count is zero. `count` returns the count as a read-only signal, so reading it inside a computed or an effect tracks the busy state, while only the registry writes it.

The registry state, a non-exported `TaskState`, holds three things: the ID the next task receives, the IDs of open tasks, and `idle`, a promise. `idle` is fulfilled when the last open task closes. It is replaced by a fresh promise when a task opens on a stable registry, so each busy period has its own promise. A stable registry holds an already fulfilled promise. `whenStable` returns that promise, and `waitStable` blocks on it for at most `millis` milliseconds and reports whether the registry became stable in time. Closing the last task fulfils the promise under the lock, which wakes every waiter at once.

`opener` returns an `Opener`, a thunk that calls `add` on this registry. Lower layers that count work, such as a resource counting its loads, receive the opener and never import this module, so the App layer stays above them.

## Negative Logic (Prohibited Paths)

- Never write the count signal from outside the registry; expose it only through `count`.
- Never close a task while holding the registry lock from inside its own closer.
- Never treat a closer as a way to re-open a task; a closed task stays closed.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why does add return an idempotent closer?
  **A:** Retry and cleanup paths may close the same task twice. The count must never fall below the number of open tasks, so a second close is a no-op rather than an error.
- **Q:** Why is the count a signal?
  **A:** Effects and views react to a busy state. Callers receive a read-only view through `count`, so only the registry can change the value the readers see.
- **Q:** Why does run wrap its work?
  **A:** `run` closes the task after the work returns, so a caller who only wants the value cannot forget to close the task it opened.
- **Q:** Why a promise instead of polling?
  **A:** A waiter blocks on the promise and wakes when the last task closes. Polling the count would wake on a timer, spend work while nothing changed, and could miss a short busy period between two polls.
- **Q:** Why `opener`?
  **A:** Lower layers count their work through the Core `Opener` role, which is a thunk returning a closer. The resource layer can therefore count loads as pending work without depending on the App layer, which sits above it.

## Related

- [[src/PuduLangSmf/Core/Epoch]] — the reactive runtime that owns the count signal.
- [[src/PuduLangSmf/Signals/Signal]] — the writable and read-only signal forms of the count.
- [[src/PuduLangSmf/App/Application]] — waits on these tasks while initializers run.
- [[src/PuduLangSmf/Core/Callback]] — the `Opener` role that `opener` returns.
- [[src/PuduLangSmf/App/_MOC]] — the App layer catalogue.

## Referenced by
[[src/PuduLangSmf/App/Application]]
[[src/PuduLangSmf/App/_MOC]]
[[src/examples/AppLifecycle]]
[[src/PuduLangSmf/App/Services]]
