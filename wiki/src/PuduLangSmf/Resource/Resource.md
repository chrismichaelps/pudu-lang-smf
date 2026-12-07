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
