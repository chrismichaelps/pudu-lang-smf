# Pudu State Management Foundation (`pudu-lang-smf`)

A next-generation, high-performance reactive state management and dependency injection foundation written 100% in Pudu (`>=0.1.4 <0.2.0`), designed to scale cleanly from a single component to enterprise multi-domain applications.

## Architecture

Built on strict acyclic dependency layers (`Constants` → `Core` → `Signals` → `Di` → `Resource` → `Store` / `Forms` → `Web` → `Root`) and powered natively by the Pudu package ecosystem:

- **Hierarchical Dependency Injection (`PuduLangSmf.Di`):** Typed, tree-shakable `InjectionToken`, `EnvironmentInjector`, child & host injectors, factory-dispatched `ProviderKind` (`UseValue`, `UseFactory`, `UseExisting`, `Multi` multi-providers), full resolution modifiers (`optional`, `selfOnly`, `skipSelf`, `hostOnly`), and cascading `DestroyRef` lifecycle cleanup.
- **Generic Reactive Signals (`PuduLangSmf.Signals`):** `Std.Sync.AtomicInt` epoch clock, generic `WritableSignal[T]` & read-only `Signal[T]`, lazy memoized `Computed[T]` with automatic dependency tracking and diamond short-circuiting, writable `LinkedSignal[S, T]` that resets on source changes, `EffectRef` with cleanup hooks, `untracked`, component bindings (`InputSignal`, `OutputEmitter`, two-way `ModelSignal`), and keyed list reconciliation (`Track.diff`).
- **Declarative Async Resources (`PuduLangSmf.Resource`):** Six-state `ResourceRef[T]` (`Idle | Loading | Reloading | Resolved | Failed | Local`) with stale-generation guards, optimistic local overrides, `PuduLangResilience` pipelines, and `HttpResource` backed by `PuduLangHttpClient`.
- **Composable Signal Store (`PuduLangSmf.Store`):** `SignalStore[S]` with memoized `Computed` selectors, `PuduLangMediator` outcome dispatch, `PuduLangLog` structured telemetry, normalized `EntityCollection[T]`, and `@unstable("time-travel")` `undo` / `redo`.
- **Service Layers & Compile-Time Attributes (`PuduLangSmf.Di.Layer`, `PuduLangSmf.Core.Attributes`):** Composable DAG service layers (`succeed`, `fromFactory`, `scoped`, `merge`, `provide`, `provideMerge`, `validate`, `build`) and compiler-checked state attributes (`@injectable`, `@state_key`, `@persist`, `@redact`, `@transient`, `@input_field`, `@model_field`) with `derives StateSnapshot`.
- **Schema-Driven Signal Forms (`PuduLangSmf.Forms`):** `@unstable("signal-forms")` `SignalForm[T]` and `FieldState` backed by `PuduLangValidator`.
- **SSR Hydration, Deferred Views & DevTools (`PuduLangSmf.Web`):** XSS-safe JSON `Hydration`, `Defer` incremental hydration triggers, zero-dependency browser runtime via `Std.Web.Script`, stylesheet via `Std.Web.Style`, and `InspectorLayout` following the `Layout` composition pattern.

## Install

```bash
pudu install @chrismichaelps/pudu-lang-smf@0.1.0
```

## Verification

```bash
pudu check $(find src test tools examples -name '*.pudu')
pudu fmt --check src test tools examples
pudu lint src test tools examples
pudu test test
pudu run tools/Layers.pudu
pudu test tools/LayersTest.pudu
pudu run examples/ReactiveApp.pudu
```
