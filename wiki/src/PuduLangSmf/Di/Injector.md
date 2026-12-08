---
type: module
path: "@root/src/PuduLangSmf/Di/Injector.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Di.Injector]
---

# PuduLangSmf.Di.Injector

## Purpose

typed hierarchical dependency injection with multi-providers, modifiers, scoped defaults, cycle and teardown checks, and isolated runtime

## Interface

### Signatures

```pudu
export type DiError = NotFound(Str) | Cycle(Array[Str]) | Destroyed(Str)
export type Factory[T] = fn(&Injector) -> T
export type Provider
export type Injector
# private (not exported): type Deliver = fn(&Injector, Str) -> Result[(), DiError]
export fn useValue[T](tok: &Token.InjectionToken[T], value: T) -> Provider
export fn useFactory[T](tok: &Token.InjectionToken[T], make: Factory[T]) -> Provider
export fn useExisting[T](tok: &Token.InjectionToken[T], target: &Token.InjectionToken[T]) -> Provider
export fn useMultiValue[T](tok: &Token.MultiToken[T], value: T) -> Provider
export fn useMultiFactory[T](tok: &Token.MultiToken[T], make: Factory[T]) -> Provider
export fn createEnvironment(name: Str, providers: Array[Provider]) -> Injector
export fn createChild(parent: &Injector, name: Str, providers: Array[Provider]) -> Injector
export fn createHost(parent: &Injector, name: Str, providers: Array[Provider]) -> Injector
export fn injectWith[T](inj: &Injector, tok: &Token.InjectionToken[T], opts: Token.InjectOptions) -> Result[Option[T], DiError]
export fn inject[T](inj: &Injector, tok: &Token.InjectionToken[T]) -> Result[T, DiError]
export fn injectOptional[T](inj: &Injector, tok: &Token.InjectionToken[T]) -> Option[T]
export fn injectMulti[T](inj: &Injector, tok: &Token.MultiToken[T]) -> Array[T]
export fn runInInjectionContext[T](inj: &Injector, action: Factory[T]) -> T
export fn runtime(inj: &Injector) -> Epoch.Runtime
export fn destroyRef(inj: &Injector) -> DestroyRef.DestroyRef
export fn destroy(inj: &Injector) -> ()
export fn describe(err: &DiError) -> Str
```

## Algorithm

A `Provider` is an erased recipe; `buildLayer` calls its `bind` once per layer, so each layer gets its own binding and its own factory memo. Every layer carries its own teardown handle (`owner`); the injector's `destroyHandle` is its local layer's owner. Resolution walks layers from local to root honoring `self`, `skipSelf`, and `host`, then delivers from the found layer through a view of the injector that starts at that layer, uses that layer's teardown handle, and extends the resolution `path` with the token being built. A factory's dependencies therefore resolve from where it is bound, and teardown it registers through `destroyRef(view)` runs when the layer that holds it is destroyed, never when the requester is. Before any lookup, a destroyed injector answers `Destroyed(name)`, and a token already on the path answers `Cycle(path)` with the full chain, for example `[a, b, a]`; aliases follow the same path, so one rule bounds factory and alias cycles. A factory memo and a scoped default memo are filled first-writer-wins under a lock: two concurrent first resolutions may both run the factory, but every caller receives the value stored first. An unbound token with a default factory is memoized in the layer chosen by `SCOPE_ANCHORS`, a const table keyed by `Kind.ProvidedIn`: `Root` uses the outermost layer, `Environment` the nearest environment layer, `Feature` the requesting injector's own layer, and `Transient` builds on every request. Multi providers append into the request's array from root to local; a multi factory that collects its own token sees an empty array instead of recursing, and a destroyed injector collects nothing. `describe` renders an error as its stable code from `Constants.Codes` followed by the token or path, such as `SMF_DI_CYCLE: a -> b -> a`.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.
- Never resolve from a destroyed injector; answer `Destroyed`.
- Never hand a factory the requester's teardown handle; a view carries the bound layer's handle.
- Never recurse into a token already on the resolution path; answer `Cycle` with the path.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Di.Injector` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Di.Injector` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** How does a child injector avoid leaking into its parent?
  **A:** `createChild` and `createHost` share `attach`, which registers the cascade hook on the parent and registers, on the child, a hook that unregisters it. Parent teardown still cascades; child teardown leaves the parent's hook count unchanged. _Rejected:_ weak parent references, which the runtime does not offer.
- **Q:** Why does a factory see its own layer rather than the requester?
  **A:** A root service built from a child's override would change depending on who asked first, and the memo would pin whichever value came first. Resolving from the bound layer makes the result independent of the requester. _Rejected:_ passing the requesting injector.
- **Q:** Why is `providedIn` a lookup table?
  **A:** `ProvidedIn` is a closed kind, so its scope anchor is a const factory table, not a condition ladder; the previous implementation stored the field and ignored it. _Rejected:_ a match ladder in `resolveDefault`.
- **Q:** Where did `MultiMismatch` go?
  **A:** Multi tokens are their own type, `MultiToken[T]`, so resolving one as a single value no longer type-checks. _Rejected:_ a runtime flag check.
- **Q:** Why is there a named Factory type?
  **A:** `Factory[T] = fn(&Injector) -> T` names the builder role shared by `useFactory`, `useMultiFactory`, `runInInjectionContext`, and the layer builders. _Rejected:_ repeating the inline function type at each site.
- **Q:** Why does Provider no longer have a multi field?
  **A:** `Kind.ProviderKind` alone decides single versus multi dispatch, so a separate flag could disagree with the kind. _Rejected:_ a redundant `multi` field on Provider.
- **Q:** Why does a cycle carry the whole path instead of one token?
  **A:** The token that closes a cycle is rarely the one to fix; the path names every hop, so the reader sees which provider to break. _Rejected:_ a depth counter, which only bounded aliases and let factory cycles recurse until the stack overflowed.
- **Q:** Why does `Cycle` replace `AliasCycle`?
  **A:** Aliases and factories now share one path check, so a separate alias variant would describe a subset of the same failure. _Rejected:_ keeping both, which splits one failure into two names.
- **Q:** Why first-writer-wins rather than holding the lock while the factory runs?
  **A:** A factory may resolve other tokens bound at the same layer; holding a non-reentrant lock across it would deadlock. Storing the first finished value keeps one shared instance for every caller. _Rejected:_ building under the lock.
- **Q:** Why does each layer own a teardown handle?
  **A:** A root service registering cleanup through the requester's handle was torn down when that requester died while the memo still served it. _Rejected:_ registering on the environment root, which would delay feature-scoped cleanup to shutdown.

## Related

- [[src/PuduLangSmf/Web/Router]] — the router resolves route-scoped providers through this injector.
- [[src/PuduLangSmf/Web/Route]] — route definitions carry the providers for a route child injector.
- [[src/PuduLangSmf/Core/Callback]] — `Thunk` for default factories.
- [[src/PuduLangSmf/Constants/Limits]] — `MAX_ALIAS_DEPTH`, deprecated since 0.1.2; the resolution path bounds cycles.
- [[src/PuduLangSmf/Constants/Codes]] — `DI_NOT_FOUND`, `DI_CYCLE`, `DI_DESTROYED` used by `describe`.
- [[src/PuduLangSmf/Testing/Fixtures]] — provides named injector factories for specs.
- [[src/PuduLangSmf]] — the facade builds environments with this module.

## Referenced by

[[src/PuduLangSmf/Constants/Limits]]
[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Di/_MOC]]
[[src/PuduLangSmf/Testing/Fixtures]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/Router]]
[[src/PuduLangSmf]]
[[src/tools/Smf/Sources]]
