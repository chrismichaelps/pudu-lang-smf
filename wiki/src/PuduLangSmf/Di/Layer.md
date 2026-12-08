---
type: module
path: "@root/src/PuduLangSmf/Di/Layer.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Di.Layer]
---

# PuduLangSmf.Di.Layer

## Purpose

Composable dependency graph layers for structured service wiring, topological validation, and scoped resource cleanup.

## Interface

### Signatures

```pudu
export type LayerError
export type LayerNode
export type ServiceLayer
export fn succeed[T](tok: &Token.InjectionToken[T], value: T) -> ServiceLayer
export fn fromFactory[T](tok: &Token.InjectionToken[T], requires: Array[Token.TokenRef], factory: Injector.Factory[T]) -> ServiceLayer
export fn scoped[T](tok: &Token.InjectionToken[T], requires: Array[Token.TokenRef], acquire: Injector.Factory[T], release: Callback) -> ServiceLayer
export fn merge(left: &ServiceLayer, right: &ServiceLayer) -> ServiceLayer
export fn provide(target: &ServiceLayer, dependency: &ServiceLayer) -> ServiceLayer
export fn provideMerge(target: &ServiceLayer, dependency: &ServiceLayer) -> ServiceLayer
export fn requirements(layer: &ServiceLayer) -> Array[Str]
export fn validate(layer: &ServiceLayer) -> Result[Array[Str], LayerError]
export fn isExposed[T](layer: &ServiceLayer, tok: &Token.InjectionToken[T]) -> Bool
export fn inspect(layer: &ServiceLayer) -> Validation.ValidationResult
export fn build(name: Str, layer: &ServiceLayer) -> Result[Injector.Injector, LayerError]
export fn buildChild(parent: &Injector.Injector, name: Str, layer: &ServiceLayer, parentTokens: Array[Token.TokenRef]) -> Result[Injector.Injector, LayerError]
```

## Algorithm

Each `ServiceLayer` stores a list of `LayerNode` descriptors declaring its provided token ID, upstream requirements, provider strategy, and optional release hook. `merge`, `provide`, and `provideMerge` compose nodes without mutating inputs. `topoOrder` validates that every requirement is satisfied and no cycle exists before `build` or `buildChild` constructs the `Injector` and attaches scoped release callbacks to its `DestroyRef`.

## Negative Logic (Prohibited Paths)

- Never build an `Injector` from a layer with unsatisfied requirements or cyclic dependencies.
- Never import effectful `Std.*` modules; resource acquisition stays inside caller-supplied closures.

## Grill Log

- **Q:** Why model service wiring as composable `ServiceLayer` values in addition to flat provider arrays?
  **A:** Flat provider lists hide upstream dependencies until runtime lookup fails. Composable layers make dependencies explicit, catch missing tokens and cycles before construction, and tie scoped release hooks directly to `DestroyRef`. _Rejected:_ flat unordered provider arrays as the only composition tool.
- **Q:** How does `build` re-export typed values?
  **A:** Each node carries a `reexport` closure created with its typed token; `build` resolves the value from the internal injector and binds it as a typed value provider in the exposed environment. Requirement lists take `Token.TokenRef` because they only need identity. _Rejected:_ rebuilding a token from its string ID, which loses the type.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Referenced by

[[src/PuduLangSmf/Di/_MOC]]
[[src/PuduLangSmf/Di/Diagnostics]]
