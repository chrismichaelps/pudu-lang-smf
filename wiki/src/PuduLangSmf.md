---
type: module
path: "@root/src/PuduLangSmf.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf]
---

# PuduLangSmf

## Purpose

ergonomic top-level facade for Pudu State Management Foundation

## Interface

### Signatures

```pudu
export fn createEnvironment(name: Str, providers: Array[Injector.Provider]) -> Injector.Injector
export fn layerSucceed[T](tok: &Token.InjectionToken[T], value: T) -> Layer.ServiceLayer
export fn layerFrom[T](tok: &Token.InjectionToken[T], requires: Array[Token.TokenRef], factory: Injector.Factory[T]) -> Layer.ServiceLayer
export fn layerScoped[T](tok: &Token.InjectionToken[T], requires: Array[Token.TokenRef], acquire: Injector.Factory[T], release: Callback) -> Layer.ServiceLayer
export fn layerMerge(left: &Layer.ServiceLayer, right: &Layer.ServiceLayer) -> Layer.ServiceLayer
export fn layerProvide(target: &Layer.ServiceLayer, dependency: &Layer.ServiceLayer) -> Layer.ServiceLayer
export fn layerProvideMerge(target: &Layer.ServiceLayer, dependency: &Layer.ServiceLayer) -> Layer.ServiceLayer
export fn buildLayer(name: Str, layer: &Layer.ServiceLayer) -> Result[Injector.Injector, Layer.LayerError]
export fn token[T](id: Str, label: Str) -> Token.InjectionToken[T]
export fn signal[T](env: &Injector.Injector, initial: T) -> Signal.WritableSignal[T]
export fn computed[T](env: &Injector.Injector, derive: Thunk[T]) -> Computed.Computed[T]
export fn linkedSignal[S, T](env: &Injector.Injector, source: Signal.Signal[S], compute: Linked.Compute[S, T]) -> Linked.LinkedSignal[S, T]
export fn effect(env: &Injector.Injector, runner: CallbackOf[CallbackOf[Callback]]) -> Effect.EffectRef
export fn batch[T](env: &Injector.Injector, action: Thunk[T]) -> T
export fn untracked[T](env: &Injector.Injector, action: Thunk[T]) -> T
export fn input[T](env: &Injector.Injector, name: Str, defaultValue: T) -> Binding.InputSignal[T]
export fn output[T](name: Str) -> Binding.OutputEmitter[T]
export fn model[T](env: &Injector.Injector, name: Str, initial: T) -> Binding.ModelSignal[T]
export fn resource[T](env: &Injector.Injector, name: Str) -> Resource.ResourceRef[T]
export fn store[S](env: &Injector.Injector, name: Str, initial: S) -> SignalStore.SignalStore[S]
export fn entities[T]() -> Entities.EntityCollection[T]
export fn form[T](modelSignal: Signal.WritableSignal[T], validator: Validator.Validator[T]) -> SignalForm.SignalForm[T]
export fn pipe[I, O](name: Str, transform: Mapper[I, O]) -> Pipe.Pipe[I, O]
export fn createRouter(env: &Injector.Injector, routes: Array[Route.Route], initialPath: Str) -> Router.Router
export fn mountComponent(parent: &Injector.Injector, spec: &Component.Spec, slots: Map[Str, H.Node]) -> Component.ComponentRef
export fn appPage(cfg: &AppLayout.AppShell, title: Str, description: Str, activePath: Str, env: &Injector.Injector, entries: &Array[Hydration.SignalEntry], content: H.Node) -> Str
export fn appWorkspace(cfg: &AppLayout.AppShell, title: Str, description: Str, activePath: Str, env: &Injector.Injector, entries: &Array[Hydration.SignalEntry], content: H.Node) -> Str
export fn inspectorPage(title: Str, lead: Str, inj: &Injector.Injector, entries: &Array[Hydration.SignalEntry]) -> Str
export fn testBed(name: Str, providers: Array[Injector.Provider]) -> TestBed.TestBed
export fn inspectSecurity(ctx: Security.SecurityContext, raw: Str) -> Validation.ValidationResult
export fn validateLayer(layer: &Layer.ServiceLayer) -> Validation.ValidationResult
export fn validateComponent(spec: &Component.Spec) -> Validation.ValidationResult
export fn validateRoutes(routes: &Array[Route.Route]) -> Validation.ValidationResult
export fn validateShell(cfg: &AppLayout.AppShell) -> Validation.ValidationResult
export fn validateDefer(spec: &Defer.DeferSpec) -> Validation.ValidationResult
```

## Algorithm

Implements `PuduLangSmf` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies. `effect` registers with the runtime schedule, so it re-runs after each write to a signal it read; `batch` groups several writes into one settle. `validateRoutes` delegates to `Web.RouteCheck.validateRoutes`, so the facade and the module report the same codes.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do signatures use the shared Callback types?
  **A:** Signatures use the shared Callback types so each function-typed parameter reads by its role.

## Related

- [[src/PuduLangSmf/Core/Callback]] — shared callback aliases used across the facade.
- [[src/PuduLangSmf/Signals/Linked]] — `Compute` for `linkedSignal`.
- [[src/PuduLangSmf/Web/Route]] — `Array[Route]` for `createRouter`.
- [[src/PuduLangSmf/Web/RouteCheck]] — `validateRoutes` delegates to it.
- [[src/PuduLangSmf/Web/Router]] — `createRouter` returns this router.
- [[src/PuduLangSmf/Web/Component]] — `mountComponent` takes a component spec.
- [[src/PuduLangSmf/Resource/Resource]] — `resource` builds this resource.
- [[src/PuduLangSmf/Core/Security]] — `inspectSecurity`.
- [[src/PuduLangSmf/Store/SignalStore]] — `store` builds this store.
- [[src/PuduLangSmf/Di/Injector]] — environments and layers.
- [[src/PuduLangSmf/Core/Schedule]] — `batch` groups writes and settles effects once.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Core/Schedule]]
[[src/PuduLangSmf/Core/Security]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Resource/Resource]]
[[src/PuduLangSmf/Signals/Linked]]
[[src/PuduLangSmf/Store/SignalStore]]
[[src/PuduLangSmf/Web/Component]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/Router]]
[[src/_MOC]]
