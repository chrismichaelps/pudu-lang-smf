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
```

Adopted by `Core.DestroyRef`, `Signals.Effect`, `Signals.Binding`, `Di.Layer`, `Web.Component`, and the root `Smf` facade.

## Algorithm

Pure type aliases with no runtime behaviour. `Callback` is a zero-argument side-effect function; `CallbackOf[A]` receives one value or context. Value-returning functions (factories, transforms, derivations) are not callbacks and keep their `fn(...) -> T` types.

## Negative Logic (Prohibited Paths)

- Never spell a void-returning function type as `fn(...) -> ()` in `src/`; use `Callback` or `CallbackOf[A]` (imported as `import PuduLangSmf.Core.Callback {Callback, CallbackOf}`).
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why a dedicated `Core.Callback` module instead of repeating `fn() -> ()`?
  **A:** One named vocabulary makes every hook readable at a glance ("callback") and gives a single place to evolve the contract. Placed in `Core` so every upper layer may import it. _Rejected:_ per-module aliases, which would fragment the name.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]]
