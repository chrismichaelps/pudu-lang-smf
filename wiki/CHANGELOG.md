---
type: changelog
tags: [changelog]
---

# Changelog

## 2026-12-06 — Performance Audit, TestBed, Governance & Documentation Site

- Upgraded `Epoch.recordRead` from O(N) linear scan to O(1) `Set[Int]` deduplication via `CaptureFrame`.
- Eliminated unused `EqualityKind` dead code in `Core.Kind` and replaced per-lookup provider dispatch allocation in `Di.Injector` with a zero-allocation `const DIRECT_EVAL` table.
- Added `PuduLangSmf.Testing.TestBed` (layer rank 7, pure) with isolated DI provider overrides, component mounting, and deterministic effect flushing, plus `TestBedTest.pudu` and mirrored wiki documentation.
- Updated `Web.InspectorStyles` with Pudu's signature blue `.hero-banner` styling and `scroll-behavior: smooth`.
- Added standard Apache-2.0 `LICENSE`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, and `.github/` templates & CI workflow.
- Added full `website/` documentation site built with `pudu-lang-docgen` (`Styles.pudu`, `Scripts.pudu`, `docgen.json`, `build.sh`, and 11 SMF guide pages with blue page banners and smooth anchor scrolling).

## 2026-12-06 — Initial 0.1.0 Foundation

- Initialized `pudu-lang-smf` with strict acyclic dependency layers (`Constants` -> `Core` -> `Signals` -> `Di` -> `Resource` -> `Store` / `Forms` -> `Web` -> `Root`), enforced by `tools/Layers.pudu`.
- Implemented isolated lock-free reactive `Epoch.Runtime`, `DestroyRef`, and factory-dispatched `Core.Kind` tables.
- Implemented generic `Signal[T]`, `WritableSignal[T]`, lazy `Computed[T]` with automatic dependency tracking, `LinkedSignal[S, T]`, `EffectRef`, component `Binding` (`InputSignal`, `OutputEmitter`, `ModelSignal`), and O(N) keyed `Track.diff`.
- Implemented hierarchical DI (`InjectionToken`, `InjectOptions`, `EnvironmentInjector`, child/host injectors, `multi` providers, cascading `DestroyRef`).
- Integrated Pudu ecosystem packages: `PuduLangResilience` and `PuduLangHttpClient` (`Resource`, `HttpResource`), `PuduLangMediator` and `PuduLangLog` (`SignalStore`), and `PuduLangValidator` (`SignalForm`).
- Implemented SSR `Hydration`, `Defer` incremental hydration blocks, `Std.Web.Script` `BridgeScript`, `Std.Web.Style` `InspectorStyles`, and `Layout`-pattern `InspectorLayout`.

## Referenced by

[[00-INDEX]]
