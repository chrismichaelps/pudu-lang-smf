---
type: module
path: "@root/src/PuduLangSmf/Di/Token.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Di.Token]
---

# PuduLangSmf.Di.Token

## Purpose

typed tree-shakable InjectionToken and resolution InjectOptions

## Interface

### Signatures

```pudu
export type Slots[T]
export type InjectionToken[T]
export type MultiToken[T]
export type TokenRef
export type InjectOptions
export fn create[T](id: Str, label: Str) -> InjectionToken[T]
export fn withFactory[T](id: Str, label: Str, providedIn: Kind.ProvidedIn, factory: Thunk[T]) -> InjectionToken[T]
export fn multi[T](id: Str, label: Str) -> MultiToken[T]
export fn ref[T](tok: &InjectionToken[T]) -> TokenRef
export fn put[T](slots: &Slots[T], key: Str, value: T) -> ()
export fn take[T](slots: &Slots[T], key: Str) -> Option[T]
export fn defaultOptions() -> InjectOptions
export fn optional() -> InjectOptions
export fn selfOnly() -> InjectOptions
export fn skipSelf() -> InjectOptions
export fn hostOnly() -> InjectOptions
```

## Algorithm

Tokens carry their value type. Each token owns a `Slots[T]` hand-off: a mutex-guarded map from request key to value. An erased provider binding writes its typed value under the request key with `put`, and the resolving call removes it with `take`, so values cross the type-erased injector layers without casts or string encoding. `MultiToken[T]` collects into `Slots[Array[T]]`. `TokenRef` is the erased identity used in dependency lists. `multi` tokens are a separate type, so a multi token can never be resolved as a single value.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Di.Token` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Di.Token` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** How do typed values cross type-erased layers without a dynamic type?
  **A:** A layer stores bindings whose closures were created with the token's typed `Slots[T]`; a binding delivers by writing into that slot under a key owned by one request, and `inject[T]` reads it back through the same typed token. _Rejected:_ string-encoding every value, which pushed parsing and type errors to every call site.
- **Q:** Why a request key instead of one slot per token?
  **A:** Concurrent resolutions of one token from different injectors or tasks would overwrite a single slot. Keys combine `Epoch.identity` with a runtime-local ID, unique across live runtimes. _Rejected:_ a per-token lock held across resolution, which deadlocks on alias chains.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Referenced by

[[src/PuduLangSmf/Di/_MOC]]

