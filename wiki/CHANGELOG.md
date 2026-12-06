---
type: changelog
tags: [changelog]
---

# Changelog

## 2026-12-06 — Initial 0.1.0 Foundation

- Initialized `pudu-lang-smf` with strict acyclic dependency layers (`Constants` -> `Core` -> `Signals` -> `Di` -> `Resource` -> `Store` / `Forms` -> `Web` -> `Root`), enforced by `tools/Layers.pudu`.
- Implemented isolated lock-free reactive `Epoch.Runtime`, `DestroyRef`, and factory-dispatched `Core.Kind` tables.
- Implemented generic `Signal[T]`, `WritableSignal[T]`, lazy `Computed[T]` with automatic dependency tracking, `LinkedSignal[S, T]`, `EffectRef`, component `Binding` (`InputSignal`, `OutputEmitter`, `ModelSignal`), and O(N) keyed `Track.diff`.
- Implemented hierarchical DI (`InjectionToken`, `InjectOptions`, `EnvironmentInjector`, child/host injectors, `multi` providers, cascading `DestroyRef`).
- Integrated Pudu ecosystem packages: `PuduLangResilience` and `PuduLangHttpClient` (`Resource`, `HttpResource`), `PuduLangMediator` and `PuduLangLog` (`SignalStore`), and `PuduLangValidator` (`SignalForm`).
- Implemented SSR `Hydration`, `Defer` incremental hydration blocks, `Std.Web.Script` `BridgeScript`, `Std.Web.Style` `InspectorStyles`, and `Layout`-pattern `InspectorLayout`.

## Referenced by

[[00-INDEX]]
