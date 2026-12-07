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

hierarchical dependency injection with multi-providers, modifiers, and isolated runtime

## Interface

### Signatures

```pudu
export type DiError
export type Provider
export type Injector
export fn useValue(tok: &Token.InjectionToken, value: Str) -> Provider
export fn useFactory(tok: &Token.InjectionToken, make: fn(&Injector) -> Str) -> Provider
export fn useExisting(tok: &Token.InjectionToken, target: &Token.InjectionToken) -> Provider
export fn useMultiValue(tok: &Token.InjectionToken, value: Str) -> Provider
export fn useMultiFactory(tok: &Token.InjectionToken, make: fn(&Injector) -> Str) -> Provider
export fn createEnvironment(name: Str, providers: Array[Provider]) -> Injector
export fn createChild(parent: &Injector, name: Str, providers: Array[Provider]) -> Injector
export fn createHost(parent: &Injector, name: Str, providers: Array[Provider]) -> Injector
export fn injectWith(inj: &Injector, tok: &Token.InjectionToken, opts: Token.InjectOptions) -> Result[Option[Str], DiError]
export fn inject(inj: &Injector, tok: &Token.InjectionToken) -> Result[Str, DiError]
export fn injectOptional(inj: &Injector, tok: &Token.InjectionToken) -> Option[Str]
export fn injectMulti(inj: &Injector, tok: &Token.InjectionToken) -> Array[Str]
export fn runInInjectionContext[T](inj: &Injector, action: fn(&Injector) -> T) -> T
export fn runtime(inj: &Injector) -> Epoch.Runtime
export fn destroyRef(inj: &Injector) -> DestroyRef.DestroyRef
export fn destroy(inj: &Injector) -> ()
```

## Algorithm

Implements `PuduLangSmf.Di.Injector` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Di.Injector` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Di.Injector` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** How does a child injector avoid leaking into its parent?
  **A:** `createChild` and `createHost` share `attach`, which registers the cascade hook on the parent and registers, on the child, a hook that unregisters it. Parent teardown still cascades; child teardown leaves the parent's hook count unchanged. _Rejected:_ weak parent references, which the runtime does not offer.

## Referenced by

[[src/PuduLangSmf/Di/_MOC]]
