---
type: module
path: "@root/src/PuduLangSmf/Resource/Resource.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Resource.Resource]
---

# PuduLangSmf.Resource.Resource

## Purpose

declarative 6-state reactive ResourceRef[T] with cancellable background loads, resilience, and stale-generation guards

## Interface

### Signatures

```pudu
export type Snapshot[T]
export type ResourceRef[T]
export type Loader[T] = fn(Cancel.Token) -> Result[T, Str]
export type Pending = { generation: Int, stop: Cancel.Token, done: Future.Future[()] }
export fn create[T](rt: &Epoch.Runtime, name: Str) -> ResourceRef[T]
export fn trackedBy[T](res: &ResourceRef[T], opener: Opener) -> ResourceRef[T]
export fn beginLoad[T](res: &ResourceRef[T]) -> Int
export fn resolve[T](res: &ResourceRef[T], tokenGen: Int, data: T) -> Bool
export fn fail[T](res: &ResourceRef[T], tokenGen: Int, message: Str) -> Bool
export fn load[T](res: &ResourceRef[T], loader: Thunk[Result[T, Str]]) -> ()
export fn loadResilient[T](res: &ResourceRef[T], pipeline: &ResiliencePipeline.Pipeline[T, Str], loader: Mapper[ResilienceContext.Context, Result[T, Str]]) -> ()
export fn fetch[T](res: &ResourceRef[T], loader: Loader[T]) -> Pending
export fn wait(pending: &Pending) -> Bool
export fn abort[T](res: &ResourceRef[T]) -> Bool
export fn setLocal[T](res: &ResourceRef[T], nextVal: T) -> ()
export fn value[T](res: &ResourceRef[T]) -> Option[T]
export fn status[T](res: &ResourceRef[T]) -> Kind.ResourceStatus
export fn error[T](res: &ResourceRef[T]) -> Option[Str]
export fn hasValue[T](res: &ResourceRef[T]) -> Bool
export fn isLoading[T](res: &ResourceRef[T]) -> Bool
```

## Algorithm

Every load begins with `beginLoad`, which advances an atomic generation counter and returns the new generation. `fetch` starts a load on its own thread through `Background.run`. It creates a stop token, installs it as `inflight` (firing the previous load's token with `Limits.CANCEL_SUPERSEDED`), and returns a `Pending` handle carrying the generation, the token, and the settle future. The loader receives the token and should return early once it fires.

Pending work is counted through the resource's `opener`. A resource made by `create` holds the no-op opener, so it counts nothing. `trackedBy` returns the same resource with a given opener, sharing its state, so a caller can count the loads of one resource as pending work of an application. `beginLoad` opens one unit of work for the load it starts and keeps its closer in `busy`. A superseding load opens its own work first and closes the work of the load it replaces afterwards, so the open count never dips between the two loads. The work closes when a load commits: `resolve` and `fail` close it only when they accept the result, so a stale result closes nothing. `abort` and `setLocal` close the work of the load in progress as well, so an aborted or replaced load never holds the count open.

When the loader returns, the thread checks the token first. A stopped load discards its outcome. Otherwise it commits through `resolve` or `fail`, which accept the result only when its generation is still current. `wait` blocks on the handle's future and reports whether the thread finished without failing. `abort` fires the in-flight token with `Limits.CANCEL_ABORTED` and settles `Loading` to `Idle`, or `Reloading` back to `Resolved`, under a fresh generation so late results cannot land.

## Negative Logic (Prohibited Paths)

- Never commit a result from a generation older than the current one.
- Never commit a result after its stop token has fired.
- Never leave a resource in `Loading` after `abort` returns `true`.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role. `Loader[T]` names the cancellable loader role, and `Thunk` and `Mapper` name the synchronous ones.
- **Q:** Why does a superseded load cancel the previous token instead of waiting for it?
  **A:** Only the newest load can be shown. Waiting would hold the resource in `Loading` for the full duration of an outdated call. The token tells the old loader why it stopped. _Rejected:_ letting stale loads finish and discarding them.
- **Q:** Why check the stop token after the loader returns, when `resolve` already checks the generation?
  **A:** A loader that ignores its token still returns a value. The token check is the first gate, so a stopped load never reaches the commit path, and the generation check covers loads that were superseded without a token fire.
- **Q:** Why does `abort` take a fresh generation?
  **A:** A load aborted just before it returned would otherwise commit under the generation that was current when it started. A new generation makes that late commit stale.
- **Q:** Why does a tracked resource take an Opener instead of the App layer's pending tasks?
  **A:** Resource sits below the App layer and cannot import `PendingTasks`. The `Opener` role in Core is a thunk that opens work and returns its closer, so the application passes `PendingTasks.opener` in, and the resource counts its loads without knowing where they are counted.
- **Q:** Why does a superseding load open its work before closing the old one?
  **A:** Closing first would drop the count to zero for an instant between the two loads, and a waiter on stability could wake in that gap and capture a page that is about to change.
- **Q:** Why does `fetch` return a handle instead of blocking?
  **A:** A handle lets the caller keep rendering, cancel the load, or wait for it when needed. `load` remains the blocking form for callers that do not need cancellation.

## Related

- [[src/PuduLangSmf/Core/Background]] — starts `fetch` loads on their own thread.
- [[src/PuduLangSmf/Constants/Limits]] — names the cancel reasons used here.
- [[src/PuduLangSmf/Core/Callback]] — supplies `Thunk`, `Mapper`, and the shared aliases.
- [[src/PuduLangSmf/Resource/HttpResource]] — builds HTTP loads on `fetch`.
- [[src/PuduLangSmf]] — the facade exposes `resource`.

## Referenced by

[[src/PuduLangSmf/Constants/Limits]]
[[src/PuduLangSmf/Core/Background]]
[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Resource/HttpResource]]
[[src/PuduLangSmf/Resource/_MOC]]
[[src/PuduLangSmf]]
[[src/examples/AppLifecycle]]
