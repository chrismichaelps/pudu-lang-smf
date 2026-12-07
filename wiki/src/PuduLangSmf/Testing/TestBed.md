---
type: module
path: "@root/src/PuduLangSmf/Testing/TestBed.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Testing.TestBed]
---

# PuduLangSmf.Testing.TestBed

## Purpose

Isolated testing harness for DI provider overrides, component mounting, and deterministic effect flushing without shared global state.

## Interface

### Signatures

```pudu
export type TestBed = { env: Injector.Injector, effects: Array[Effect.EffectRef] }
export fn configure(name: Str, providers: Array[Injector.Provider]) -> TestBed
export fn overrideValue[T](bed: &TestBed, tok: &Token.InjectionToken[T], value: T) -> TestBed
export fn inject[T](bed: &TestBed, tok: &Token.InjectionToken[T]) -> Result[T, Injector.DiError]
export fn mount(bed: &TestBed, spec: &Component.Spec, slots: Map[Str, H.Node]) -> Component.ComponentRef
export fn trackEffect(bed: &TestBed, eff: Effect.EffectRef) -> TestBed
export fn flush(bed: &TestBed) -> Int
export fn destroy(bed: &TestBed) -> ()
```

## Algorithm

Each `TestBed` owns an isolated `Injector` with its own reactive `Epoch.Runtime` and `DestroyRef`. `configure` calls `Schedule.hold` on that runtime, so its effects do not run on signal writes; they run only when `flush` is called. `overrideValue` forks a child injector with a shadowed provider so parent test environments remain immutable. `flush` deterministically synchronizes tracked effects and returns the re-execution count.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never share global mutable reactive state between test cases.

## Grill Log

- **Q:** Why use child injectors for `overrideValue` instead of mutating the provider map in place?
  **A:** Child injectors guarantee test isolation when sharing a base test configuration across sub-tests, while preserving full hierarchical token lookup semantics. _Rejected:_ mutating a global provider registry.

## Related

- [[src/PuduLangSmf/Core/Schedule]] — `hold` keeps the test bed's effects manual for its life.
- [[src/PuduLangSmf/Signals/Effect]] — `flush` runs each tracked effect's `sync`.

## Referenced by

[[src/PuduLangSmf/Testing/_MOC]]
[[src/PuduLangSmf/Core/Schedule]]
[[src/PuduLangSmf/Signals/Effect]]
