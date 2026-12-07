---
type: changelog
tags: [changelog]
---

# Changelog

## 2026-12-07 — Test Depth

- Hydration round-trip suite (`test/PuduLangSmf/HydrationRoundTripTest.pudu`): 64 generated snapshots of hostile text (`</script>`, U+2028/U+2029 line separators, quotes, emoji) must decode back to their pairs, re-encode to the same bytes, and stay inside their script tag when embedded.
- Security fuzz suite (`test/PuduLangSmf/SecurityFuzzTest.pudu`): six properties over 400 seeded hostile inputs — `sanitizeUrl` and `sanitizeSelector` are closed and idempotent, script and data schemes never pass, parent segments never pass a route path, HTTP targets with userinfo never pass, and `on…` attributes never pass.
- Route fuzz suite (`test/PuduLangSmf/RouteFuzzTest.pudu`): 300 seeded paths check segment round-trips through doubled and trailing slashes, a static segment outranking a parameter declared before it, a trailing `**` capturing every remaining segment, and the `MAX_QUERY_PAIRS` cap with the path kept intact.
- Fix: the `SMF_ATTR` handler denylist now covers `:` (`^(?:on[a-z0-9_:-]*|…)$`), so names like `onjavascript:` no longer pass `isSafeHostAttr`. Found by the security fuzz suite.
- Reactive benchmark (`bench/ReactiveBench.pudu`, run with `pudu run`): signal write plus read, write then pull a 32-deep computed chain, write then pull a 32-wide fan, and a cached chain read. Interpreted baseline on the development machine: about 107µs per signal write plus read, 3.9ms per chain write plus pull, 2.9ms per fan write plus pull, and 27µs per cached chain read. These are interpreter figures, not native ones.
- CI checks, formats, and lints the `bench` folder.

## 2026-12-07 — Automatic Effect Scheduling

- Automatic effect scheduling: `Core.Schedule` runs every watched effect after a signal write that changes a value, in creation order, once the signal lock is released. `Signal.set`/`update` and `Linked.set` announce changes; equal writes do not. `Effect.create` registers the effect and `destroy` unwatches it; `Effect.sync` remains available for manual runs.
- Settling: one caller drains at a time through a compare-and-swap on `flushing`; a write made by an effect only marks `dirty` and the running drain picks it up; a write missed while another caller was finishing is retried.
- `Schedule.batch` and the facade `batch(env, action)` hold effects while the action writes and settle once after the outermost batch.
- Pass limit: `Constants.Limits.MAX_EFFECT_PASSES` (100) bounds the passes of one settle, so an effect that writes what it reads stops and resumes on the next write.
- `Epoch.Runtime` gains `watchers`, `watchLock`, `holds`, `flushing`, and `dirty`.
- `Testing.TestBed.configure` holds the runtime, so effects run only when `flush` is called, and `flush` counts re-runs deterministically.
- Added `Core.Schedule` with `watch`, `unwatch`, `changed`, `batch`, and `hold`.

## 2026-12-07 — Router Route Injector Lifecycle

- Nested routes: `Route.children` match under a parent route, the parent renders around `RouteContext.outlet`, and `Router.outlet` draws the active branch leaf first; `Route.isParent` and `Route.intParam` read the tree.
- Shared parent levels: a navigation keeps the leading levels whose pattern and parameters match, leaves only the changed levels (deepest first, with `canDeactivate` guards on those alone), and enters the rest under the level above. `activeTitle` returns the deepest non-empty title.
- Specificity ranking: `RoutePath.ordered` ranks static segments above `:name<int>`, `<slug>`, and `<text>`, with the end of a pattern above a trailing `**`; the first differing segment decides and ties keep declaration order. `RoutePath.matchPattern` and `findRoute` are replaced by `segmentsOf`, `parseSegment`, `ordered`, and `matchTree`.
- Typed `:name<int|slug|text>` segments and a trailing `**` segment, which binds the remaining URL segments under the `**` key. `Core.Kind` adds `ParamKind`, `ParamSpec`, `PARAM_SPECS`, `PARAM_KINDS`, and `paramSpec`; `Constants.Limits` adds `REST_SEGMENT`, `RANK_STATIC`, `RANK_END`, `RANK_REST`, and `MAX_ROUTE_DEPTH`.
- Lazy children: `Route.lazy` builds its child table on first match through a cache and lock, and `Route.childrenOf` returns eager or lazy children.
- Tree validation: `Web.RouteCheck.validateRoutes` checks the eager route tree for unsafe paths, malformed patterns, unsafe or self-referencing redirects, duplicate sibling patterns, and nesting depth (`SMF_ROUTE_PATH`, `SMF_ROUTE_PARAM`, `SMF_ROUTE_REDIRECT`, `SMF_ROUTE_DUPLICATE`, `SMF_ROUTE_DEPTH`). The facade delegates to it, and `Web.Route` no longer validates.

- Async model: `Resource.fetch` returns a cancellable `Pending` handle (`generation`, `stop`, `done`) with `wait` and `abort`; `Loader[T] = fn(Cancel.Token) -> Result[T, Str]`; a superseding load fires the previous token with `CANCEL_SUPERSEDED`, and stale generations never commit. `HttpResource.reload` returns `Option[Resource.Pending]` (`None` for an empty URL).
- Async navigation: `Router.navigateAsync`, `awaitNavigation`, and `cancelNavigation` return and drive a `Navigation {stop, outcome}` handle; a newer navigation cancels the older one, a commit lock lets only a live navigation activate, resolvers run concurrently when there are two or more, and leaving a route fires its stop token. `NavOutcome` gains `Cancelled(Str)`.
- Background work starts through the new `Core.Background.run`, which falls back to an already-fulfilled promise when no task can start.
- Added `Constants.Limits` cancel reasons `CANCEL_SUPERSEDED`, `CANCEL_ABORTED`, `CANCEL_DEACTIVATED`, and the bounds `MAX_QUERY_PAIRS` (64) and `MAX_REDIRECTS` (10).
- Route split: route definitions (`Route`, `RouteContext`, `route`, `redirect`, `validateRoutes`) moved to `Web.Route`; URL splitting and pattern matching moved to `Web.RoutePath`. `Web.Router` keeps only navigation state.
- Callback aliases replace inline function types: added `Core.Callback.Projection[S, R]`, and role aliases `Component.Renderer`, `Route.Renderer`, `Route.Resolver`, `Directive.Enhancer`, `Template.ItemRenderer[T]`, `Linked.Compute[S, T]`, and the private `Injector.Deliver`. `SignalStore` selects take `Projection`, `Security.check` predicates are `Mapper[V, Bool]`, and the facade's `linkedSignal` takes `Linked.Compute` and `createRouter` takes `Array[Route.Route]`.
- Added `Testing.Fixtures`: named callback fixtures (`holds`, `fails`, `refuse`, `page`, `view`, `text`, `constant`, `bump`) so repeated closure literals in specs become one named helper.

- Browser bridge: `bindAction` is live through delegated clicks and `window.__smf.onAction`; deferred blocks reveal and hydrate on their triggers (`immediate`, `idle`, `viewport`, `interaction`, `hover`, `when`) via the new `Web.BridgeDefer` module, with `reveal(id)`/`hydrate(id)` for programmatic control; actions and inputs inside unhydrated blocks are inert. Pending `Defer` blocks carry their content in a `<template>`. The bridge runs in CI against a server-rendered fixture (`tools/BridgeFixture.pudu`, `tools/bridge/harness.mjs`).
- Router keeps one injector per route activation, reused by `outlet` and `canDeactivate` and disposed on navigation; added `Router.dispose`. `DestroyRef` gains `register`, `unregister`, `hookCount`, and `RAN_IMMEDIATELY`, and serializes state updates; child injectors unregister their parent cascade hook when destroyed.
- `Signal.set` and `Signal.update` are atomic per signal (lock-guarded compare-and-write); `Epoch.bump` and `Epoch.allocId` use one atomic add. Concurrent writes from eight tasks no longer lose updates. Tracked evaluation stays task-confined.
- Typed dependency injection: `InjectionToken[T]`, `MultiToken[T]`, and `TokenRef`; providers, `inject`, `injectMulti`, layers, and `TestBed` carry the value type end to end. Factories resolve dependencies from the layer they are bound at. `providedIn` now selects where a default factory is memoized (`Root`, `Environment`, `Feature`, `Transient`). `MultiMismatch` is removed because multi tokens are a separate type. Breaking: requirement lists take `Token.ref(&tok)`.
- Added shared `Core.Callback` function types `Thunk[T]`, `Transform[T]`, `Mapper[I, O]`, `Equality[T]`, `Predicate[T]`, and `KeyOf[T]` beside `Callback` and `CallbackOf[A]`; signatures across `Di`, `Signals`, `Store`, `Forms`, `Resource`, `Web`, and the root facade now use them.
- Added `Di.Injector.Factory[T]`; `Provider` no longer has a `multi` field because `Kind.ProviderKind` decides dispatch.
- Added `Web.Router.Params` and `Web.Router.Resolver`; route guards are `Array[Predicate[RouteContext]]` and resolvers are `Array[(Str, Resolver)]`.
- Added attribute constants `ATTR_COMPONENT`, `ATTR_OUTLET`, `ATTR_KEY`, `ATTR_SIGNAL_ROW`, and `ATTR_FILTER` to `Constants.Limits`; `Web.Component`, `Web.InspectorLayout`, and `Web.BridgeScript` read attribute names from it.
- Removed unused `ScopeSpec`, `SCOPE_SPECS`, `scopeSpec`, `PROVIDER_LABELS`, and `providerLabel` from `Core.Kind`.
- Added `SurfaceTest.pudu`, a seven-check suite covering previously unexercised exports: facade layer builders, `buildChild` and injection context, read-only views, scoped listeners, form flags, HTTP resources, and template helpers.
- Test checks state expectations as validation rules: each check gathers observed values into a facts record and validates it with a `Security.schema` of `Security.check` rules instead of chaining boolean conditions.

## 2026-12-06 — JSDoc-style Doc Tags

- Adopted `@param`, `@returns`, and `@field` doc tags (preserved by `pudu doc`); documented in `grammar/pudu` and applied to every exported module API across `Core`, `Di`, `Signals`, `Resource`, `Store`, `Forms`, `Testing`, `Web`, and the root facade.

## 2026-12-06 — Global Callback Types

- Added `Core.Callback` (`Callback`, `CallbackOf[A]`) and replaced every void-returning `fn(...) -> ()` type in `DestroyRef`, `Effect`, `Binding`, `Layer`, `Component`, and the root facade.

## 2026-12-06 — Security Hardening, Edge-Case Fixes & Expanded Docs

- Added `Core.Security` pure sanitizers (`isSafeUrl`, `sanitizeUrl`, `isSafeRoutePath`, `isSafeHttpUrl`, `isSafeComponentSelector`, `sanitizeSelector`, `isSafeHostAttr`) blocking XSS URLs, control-char/backslash bypasses, CRLF, open redirects, path traversal, dangerous component selectors (`script`, `svg:script`, `iframe`), inline `on*` handlers, and SVG/SMIL/style sinks.
- Hardened `Web.Component`, `Web.Directive.hostAttr`, `Web.Template.attrIf`, `Web.AppLayout`, `Web.Router` (including query-parameter cap and redirect loop guard), `Resource.HttpResource`, `Web.Hydration` (full `<`/`>` JSON escaping), `Web.BridgeScript` (`Object.create(null)` + prototype key guard), and `Core.Attributes` (`@redact` excluded from `persistedFields`).
- Fixed nested DI factory singleton cache clobbering in `Di.Injector`, enforced `Layer.provide` encapsulation in `Di.Layer`, and fixed `SignalForm` disabled/readonly mutation guards and equal-length validation error diffing.
- Added `SecurityTest.pudu`, `EdgeCasesTest.pudu`, full `website/docs/reference/` section, and multi-page `Components`, `Signals`, and `DI` guides.

## 2026-12-06 — Performance Audit, TestBed, Governance & Documentation Site

- Switched `Epoch.recordRead` to set-backed deduplication via `CaptureFrame`.
- Added compile-time state attributes (`@injectable`, `@state_key`, `@persist`, `@redact`, `@transient`, `@input_field`, `@model_field`) and `derive StateSnapshot` in `Core.Attributes`.
- Added composable service dependency graph layers (`succeed`, `fromFactory`, `scoped`, `merge`, `provide`, `provideMerge`, `validate`, `build`, `buildChild`) in `Di.Layer`.
- Eliminated unused `EqualityKind` dead code in `Core.Kind` and replaced per-lookup provider dispatch allocation in `Di.Injector` with a zero-allocation `const DIRECT_EVAL` table.
- Added `PuduLangSmf.Testing.TestBed` (layer rank 7, pure) with isolated DI provider overrides, component mounting, and deterministic effect flushing, plus `TestBedTest.pudu` and mirrored wiki documentation.
- Updated `Web.InspectorStyles` with Pudu's signature blue `.hero-banner` styling and `scroll-behavior: smooth`.
- Added standard Apache-2.0 `LICENSE`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, and `.github/` templates & CI workflow.
- Added full `website/` documentation site built with `pudu-lang-docgen` (`Styles.pudu`, `Scripts.pudu`, `docgen.json`, `build.sh`, and 11 SMF guide pages with blue page banners and smooth anchor scrolling).

## 2026-12-06 — Initial 0.1.0 Foundation

- Initialized `pudu-lang-smf` with strict acyclic dependency layers (`Constants` -> `Core` -> `Signals` -> `Di` -> `Resource` -> `Store` / `Forms` -> `Web` -> `Root`), enforced by `tools/Layers.pudu`.
- Implemented isolated lock-free reactive `Epoch.Runtime`, `DestroyRef`, and factory-dispatched `Core.Kind` tables.
- Implemented generic `Signal[T]`, `WritableSignal[T]`, lazy `Computed[T]` with automatic dependency tracking, `LinkedSignal[S, T]`, `EffectRef`, component `Binding` (`InputSignal`, `OutputEmitter`, `ModelSignal`), and keyed `Track.diff`.
- Implemented hierarchical DI (`InjectionToken`, `InjectOptions`, `EnvironmentInjector`, child/host injectors, `multi` providers, cascading `DestroyRef`).
- Integrated Pudu ecosystem packages: `PuduLangResilience` and `PuduLangHttpClient` (`Resource`, `HttpResource`), `PuduLangMediator` and `PuduLangLog` (`SignalStore`), and `PuduLangValidator` (`SignalForm`).
- Implemented SSR `Hydration`, `Defer` incremental hydration blocks, `Std.Web.Script` `BridgeScript`, `Std.Web.Style` `InspectorStyles`, and `Layout`-pattern `InspectorLayout`.

## Referenced by

[[00-INDEX]]
