---
type: module
path: "@root/src/PuduLangSmf/Signals/Pipe.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Signals.Pipe]
---

# PuduLangSmf.Signals.Pipe

## Purpose

pure memoized value transform pipes for template formatting

## Interface

### Signatures

```pudu
export type Pipe[I, O]
export fn pure[I, O](name: Str, transform: Mapper[I, O]) -> Pipe[I, O]
export fn apply[I, O](pipe: &Pipe[I, O], input: I) -> O
export fn compose[A, B, C](first: Pipe[A, B], second: Pipe[B, C]) -> Pipe[A, C]
export fn overSignal[I, O](sig: &Signal.WritableSignal[I], pipe: Pipe[I, O]) -> Computed.Computed[O]
export fn trim() -> Pipe[Str, Str]
export fn currency(symbol: Str) -> Pipe[Int, Str]
export fn percent() -> Pipe[Int, Str]
```

## Algorithm

Implements `PuduLangSmf.Signals.Pipe` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Signals.Pipe` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Signals.Pipe` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Referenced by

[[src/PuduLangSmf/Signals/_MOC]]
