---
type: module
path: "@root/src/PuduLangSmf/Core/Callback.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Callback]
---

# PuduLangSmf.Core.Callback

## Purpose

shared callback function types so every hook, derivation, comparator, key, projection, and loader reads by its role

## Interface

### Signatures

```pudu
export type Callback = fn() -> ()
export type CallbackOf[A] = fn(A) -> ()
export type Thunk[T] = fn() -> T
export type Transform[T] = fn(T) -> T
export type Mapper[I, O] = fn(I) -> O
export type Equality[T] = fn(&T, &T) -> Bool
export type Predicate[T] = fn(&T) -> Bool
export type Projection[S, R] = fn(&S) -> R
export type KeyOf[T] = fn(&T) -> Str
export type Opener = Thunk[Callback]
```

Role aliases owned by a module sit next to that module's records and are not part of this module: `Web.Component.Renderer`, `Web.Route.Renderer`, `Web.Route.Resolver`, `Web.Directive.Enhancer`, `Web.Template.ItemRenderer[T]`, `Signals.Linked.Compute[S, T]`, and the private `Di.Injector.Deliver`.

## Algorithm

Pure type aliases with no runtime behaviour. `Callback` is a zero-argument side-effect function; `CallbackOf[A]` receives one value or context. Value-returning functions are not callbacks. `Thunk[T]` produces a value on demand, `Transform[T]` maps `T` to `T`, `Mapper[I, O]` converts `I` to `O`, `Equality[T]` and `Predicate[T]` take borrowed values and return `Bool`, `Projection[S, R]` reads a derived value `R` from a borrowed source `S` without copying it, and `KeyOf[T]` extracts a `Str` identity. `Opener` is a thunk that opens one unit of outstanding work and returns the callback that closes it. Its result is a `Callback`, so the closer runs for its side effect only, and the opener itself is a `Thunk` of that closer. A layer below the App layer receives an opener and counts its work through it, without importing the module that counts it. Each alias is used only where its role applies.

## Negative Logic (Prohibited Paths)

- Never spell a function type inline in a `src/` signature; use a shared alias from this module or a role alias next to its owner.
- Never spell a void-returning function type as `fn(...) -> ()`; use `Callback` or `CallbackOf[A]`.
- Never use `Callback` for a function that must return a value.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why a dedicated `Core.Callback` module instead of repeating `fn() -> ()`?
  **A:** One named vocabulary makes every hook readable at a glance ("callback") and gives a single place to evolve the contract. Placed in `Core` so every upper layer may import it. _Rejected:_ per-module aliases, which would fragment the name.
- **Q:** Why are the shared function types named by role instead of by shape?
  **A:** Shared function types are named by role so hooks, derivations, comparators, keys, and projections read the same everywhere. A type is reused only when its role matches, not just its shape. _Rejected:_ one generic function alias reused for every purpose.
- **Q:** Why add `Projection[S, R]` separately from `Mapper[I, O]`?
  **A:** A projection borrows its source (`&S`), so a store can read state without copying it. A mapper takes its input by value. The two roles differ in ownership, so they get different names.
- **Q:** Why must every function type be an alias rather than inline?
  **A:** An inline type hides its role and cannot be found by name. A named alias next to its owner makes the role greppable and keeps signatures short.
- **Q:** Why add `Opener` to Core instead of naming the App layer's opener?
  **A:** A lower layer that counts work must accept an opener without depending on the module that owns the count. Core is the one module every layer may import, so the role lives there, and the App layer supplies the value.

## Related

- [[src/PuduLangSmf/Core/Background]] — `run` takes a `Thunk[T]`.
- [[src/PuduLangSmf/Resource/Resource]] — `Loader`, `Thunk`, and `Mapper` types.
- [[src/PuduLangSmf/Signals/Linked]] — `Equality` and `Transform`.
- [[src/PuduLangSmf/Store/SignalStore]] — `Projection` and `Transform`.
- [[src/PuduLangSmf/Web/Template]] — `KeyOf`, `Mapper`, and `Thunk`.
- [[src/PuduLangSmf/Web/Component]] — `Callback` and `CallbackOf`.
- [[src/PuduLangSmf/Web/Route]] — `Predicate` guards.
- [[src/PuduLangSmf/Core/Security]] — `Mapper` for check selectors.
- [[src/PuduLangSmf/Di/Injector]] — `Thunk` for defaults.
- [[src/PuduLangSmf/Testing/Fixtures]] — returns `Callback` and `Thunk` values.
- [[src/PuduLangSmf]] — the facade uses the shared aliases.

## Referenced by

[[src/PuduLangSmf/Core/Background]]
[[src/PuduLangSmf/Core/Security]]
[[src/PuduLangSmf/Forms/FormFlow]]
[[src/PuduLangSmf/Core/_MOC]]
[[src/PuduLangSmf/App/PendingTasks]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Web/Flow]]
[[src/PuduLangSmf/Resource/Resource]]
[[src/PuduLangSmf/Signals/Linked]]
[[src/PuduLangSmf/Store/SignalStore]]
[[src/PuduLangSmf/Testing/Fixtures]]
[[src/PuduLangSmf/Web/Component]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/RouteData]]
[[src/PuduLangSmf/Web/Template]]
[[src/PuduLangSmf]]
