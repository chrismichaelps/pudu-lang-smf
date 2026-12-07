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

shared callback function types so every hook, listener, and cleanup reads as a callback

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
export type KeyOf[T] = fn(&T) -> Str
```

Adopted by `Core.DestroyRef`, `Signals.Effect`, `Signals.Binding`, `Di.Layer`, `Web.Component`, and the root `Smf` facade.

## Algorithm

Pure type aliases with no runtime behaviour. `Callback` is a zero-argument side-effect function; `CallbackOf[A]` receives one value or context. Value-returning functions are not callbacks. `Thunk[T]` produces a value on demand, `Transform[T]` maps `T` to `T`, `Mapper[I, O]` converts `I` to `O`, `Equality[T]` and `Predicate[T]` take borrowed values and return `Bool`, and `KeyOf[T]` extracts a `Str` identity. Each alias is used only where its role applies.

## Negative Logic (Prohibited Paths)

- Never spell a void-returning function type as `fn(...) -> ()` in `src/`; use `Callback` or `CallbackOf[A]` (imported as `import PuduLangSmf.Core.Callback {Callback, CallbackOf}`).
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why a dedicated `Core.Callback` module instead of repeating `fn() -> ()`?
  **A:** One named vocabulary makes every hook readable at a glance ("callback") and gives a single place to evolve the contract. Placed in `Core` so every upper layer may import it. _Rejected:_ per-module aliases, which would fragment the name.
- **Q:** Why are the shared function types named by role instead of by shape?
  **A:** Shared function types are named by role so hooks, derivations, comparators, and keys read the same everywhere. A type is reused only when its role matches, not just its shape. _Rejected:_ one generic function alias reused for every purpose.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]]
